"""Publicador contínuo 24/7 da TearTe para rodar no GitHub Actions (Python stdlib puro).

Lê `queue/fila_tearte.json`, publica no máximo 1 item pendente por canal por execução
(threads, instagram_carousel, instagram_story, facebook_page) cuja janela `scheduled_at`
já tenha chegado, e atualiza `queue/fila_tearte.json` de forma idempotente.

Segurança:
- Credenciais lidas apenas de variáveis de ambiente (GitHub Secrets).
- Nunca imprime tokens em stdout, stderr ou no arquivo JSON de saída.
"""

import argparse
import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

SITE_DIR = Path(__file__).resolve().parent.parent
QUEUE_PATH = SITE_DIR / "queue" / "fila_tearte.json"

THREADS_BASE = "https://graph.threads.net/v1.0"
META_BASE = "https://graph.facebook.com/v22.0"

SUPPORTED_CHANNELS = ("threads", "instagram_carousel", "instagram_story", "facebook_page")


def _http_json(method: str, url: str, params: dict | None = None, data: dict | None = None) -> dict:
    if params:
        sep = "&" if "?" in url else "?"
        url = f"{url}{sep}{urllib.parse.urlencode(params)}"
    body_bytes = None
    headers = {"Accept": "application/json"}
    if data is not None:
        body_bytes = urllib.parse.urlencode(data).encode("utf-8")
        headers["Content-Type"] = "application/x-www-form-urlencoded"
    req = urllib.request.Request(url, data=body_bytes, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=35) as resp:
            raw = resp.read().decode("utf-8")
            return json.loads(raw) if raw else {}
    except urllib.error.HTTPError as e:
        err_body = e.read().decode("utf-8", errors="replace")
        # Remove qualquer eventual query string com token da mensagem
        safe_path = url.split("?")[0]
        raise RuntimeError(f"HTTP {e.code} em {safe_path}: {err_body}") from None


def _threads_publish_single(token: str, user_id: str, texto: str, reply_to: str = "") -> dict:
    payload = {"media_type": "TEXT", "text": texto}
    if reply_to:
        payload["reply_to_id"] = reply_to
    c = _http_json("POST", f"{THREADS_BASE}/{user_id}/threads", params={"access_token": token}, data=payload)
    cid = c["id"]
    for _ in range(8):
        st = _http_json("GET", f"{THREADS_BASE}/{cid}", params={"access_token": token, "fields": "status,error_message"})
        status = st.get("status", "FINISHED")
        if status == "FINISHED":
            break
        if status == "ERROR":
            raise RuntimeError(f"Threads container error: {st}")
        time.sleep(2)
    pub = _http_json("POST", f"{THREADS_BASE}/{user_id}/threads_publish", params={"access_token": token}, data={"creation_id": cid})
    pid = pub["id"]
    det = _http_json("GET", f"{THREADS_BASE}/{pid}", params={"access_token": token, "fields": "id,permalink,timestamp"})
    return {"post_id": pid, "permalink": det.get("permalink")}


def publish_threads(item: dict) -> dict:
    token = os.environ.get("THREADS_ACCESS_TOKEN_TEARTE", "").strip()
    if not token:
        raise RuntimeError("THREADS_ACCESS_TOKEN_TEARTE ausente.")
    texto = item["texto"].strip()
    comentario = (item.get("comentario") or "").strip()
    if len(texto) > 500 or len(comentario) > 500:
        raise ValueError("Texto ou comentário do Threads excede 500 caracteres.")
    me = _http_json("GET", f"{THREADS_BASE}/me", params={"access_token": token, "fields": "id,username"})
    uid = me["id"]
    main_res = _threads_publish_single(token, uid, texto)
    reply_res = None
    if comentario:
        time.sleep(2)
        reply_res = _threads_publish_single(token, uid, comentario, reply_to=main_res["post_id"])
    return {
        "post_id": main_res["post_id"],
        "permalink": main_res.get("permalink"),
        "reply_id": reply_res["post_id"] if reply_res else None,
        "reply_permalink": reply_res.get("permalink") if reply_res else None,
    }


def _wait_ig_container(token: str, cid: str, loops: int = 25):
    for _ in range(loops):
        st = _http_json("GET", f"{META_BASE}/{cid}", params={"access_token": token, "fields": "status_code,status"})
        code = st.get("status_code") or st.get("status")
        if code in ("FINISHED", "PUBLISHED"):
            return
        if code in ("ERROR", "EXPIRED"):
            raise RuntimeError(f"Container IG {cid} falhou: {st}")
        time.sleep(3)
    raise RuntimeError(f"Timeout aguardando container IG {cid}.")


def _resolve_ig_id(token: str) -> str:
    ig_id = os.environ.get("IG_USER_ID_TEARTE", "").strip()
    if ig_id:
        return ig_id
    res = _http_json("GET", f"{META_BASE}/me/accounts", params={"access_token": token, "fields": "instagram_business_account{id}"})
    for row in res.get("data", []):
        ig = (row.get("instagram_business_account") or {}).get("id")
        if ig:
            return ig
    raise RuntimeError("IG_USER_ID_TEARTE não encontrado.")


def _resolve_fb_page_token(user_token: str) -> tuple[str, str]:
    page_id = os.environ.get("FB_PAGE_ID_TEARTE", "").strip()
    res = _http_json("GET", f"{META_BASE}/me/accounts", params={"access_token": user_token, "fields": "id,access_token"})
    for row in res.get("data", []):
        if not page_id or row.get("id") == page_id:
            if row.get("access_token"):
                return row["id"], row["access_token"]
    if page_id:
        return page_id, user_token
    raise RuntimeError("FB_PAGE_ID_TEARTE não encontrado.")


def publish_ig_carousel(item: dict) -> dict:
    token = os.environ.get("META_ACCESS_TOKEN_TEARTE", "").strip()
    if not token:
        raise RuntimeError("META_ACCESS_TOKEN_TEARTE ausente.")
    ig_id = _resolve_ig_id(token)
    children = []
    for u in item["image_urls"]:
        c = _http_json("POST", f"{META_BASE}/{ig_id}/media", params={"access_token": token}, data={"image_url": u, "is_carousel_item": "true"})
        _wait_ig_container(token, c["id"])
        children.append(c["id"])
    parent = _http_json(
        "POST",
        f"{META_BASE}/{ig_id}/media",
        params={"access_token": token},
        data={"media_type": "CAROUSEL", "children": ",".join(children), "caption": item["caption"].strip()},
    )
    _wait_ig_container(token, parent["id"])
    pub = _http_json("POST", f"{META_BASE}/{ig_id}/media_publish", params={"access_token": token}, data={"creation_id": parent["id"]})
    mid = pub["id"]
    det = _http_json("GET", f"{META_BASE}/{mid}", params={"access_token": token, "fields": "id,permalink"})
    return {"media_id": mid, "permalink": det.get("permalink")}


def publish_ig_story(item: dict) -> dict:
    token = os.environ.get("META_ACCESS_TOKEN_TEARTE", "").strip()
    if not token:
        raise RuntimeError("META_ACCESS_TOKEN_TEARTE ausente.")
    ig_id = _resolve_ig_id(token)
    c = _http_json(
        "POST",
        f"{META_BASE}/{ig_id}/media",
        params={"access_token": token},
        data={"media_type": "STORIES", "image_url": item["image_url"]},
    )
    _wait_ig_container(token, c["id"])
    pub = _http_json("POST", f"{META_BASE}/{ig_id}/media_publish", params={"access_token": token}, data={"creation_id": c["id"]})
    return {"media_id": pub["id"]}


def publish_fb_page(item: dict) -> dict:
    user_token = os.environ.get("META_ACCESS_TOKEN_TEARTE", "").strip()
    if not user_token:
        raise RuntimeError("META_ACCESS_TOKEN_TEARTE ausente.")
    page_id, page_token = _resolve_fb_page_token(user_token)
    payload = {"message": item["message"].strip()}
    if item.get("link"):
        payload["link"] = item["link"]
    res = _http_json("POST", f"{META_BASE}/{page_id}/feed", params={"access_token": page_token}, data=payload)
    return {"post_id": res.get("id")}


def main():
    parser = argparse.ArgumentParser(description="Publicador 24/7 da TearTe (GitHub Actions)")
    parser.add_argument("--dry-run", action="store_true", help="Apenas simula sem publicar nem alterar fila")
    args = parser.parse_args()

    if not QUEUE_PATH.is_file():
        print(f"Fila não encontrada em {QUEUE_PATH}")
        return

    queue_data = json.loads(QUEUE_PATH.read_text(encoding="utf-8"))
    items = queue_data.get("items", [])
    now_utc = datetime.now(timezone.utc)

    # Verifica disponibilidade de tokens sem imprimir nada sensível
    env_status = {
        "has_threads_token": bool(os.environ.get("THREADS_ACCESS_TOKEN_TEARTE", "").strip()),
        "has_meta_token": bool(os.environ.get("META_ACCESS_TOKEN_TEARTE", "").strip()),
        "has_fb_id": bool(os.environ.get("FB_PAGE_ID_TEARTE", "").strip()),
        "has_ig_id": bool(os.environ.get("IG_USER_ID_TEARTE", "").strip()),
    }
    print("Env check:", json.dumps(env_status))

    # Ordena cronologicamente e pega no máximo 1 item vencido por canal para evitar rajada
    due_by_channel: dict[str, dict] = {}
    sorted_items = sorted(items, key=lambda x: x.get("scheduled_at", ""))
    for item in sorted_items:
        if item.get("status") != "pending":
            continue
        ch = item.get("channel")
        if ch not in SUPPORTED_CHANNELS or ch in due_by_channel:
            continue
        sched_dt = datetime.fromisoformat(item["scheduled_at"]).astimezone(timezone.utc)
        if sched_dt <= now_utc:
            due_by_channel[ch] = item

    if not due_by_channel:
        print(f"Nenhum item pendente vencido em {now_utc.isoformat()}.")
        return

    changed = False
    had_error = False
    for ch, item in due_by_channel.items():
        if args.dry_run:
            print(f"[DRY-RUN] Publicaria {item['id']} ({ch}) agendado para {item['scheduled_at']} | exp={item.get('experiment_id')}")
            continue
        try:
            if ch == "threads":
                res = publish_threads(item)
            elif ch == "instagram_carousel":
                res = publish_ig_carousel(item)
            elif ch == "instagram_story":
                res = publish_ig_story(item)
            elif ch == "facebook_page":
                res = publish_fb_page(item)
            else:
                continue
            item["status"] = "published"
            item["published_at"] = datetime.now(timezone.utc).isoformat()
            item["result"] = res
            item.pop("last_error", None)
            changed = True
            print(f"PUBLISHED {item['id']} ({ch}): {json.dumps(res, ensure_ascii=False)}")
        except Exception as exc:
            item["status"] = "error"
            item["last_error"] = str(exc)
            item["failed_at"] = datetime.now(timezone.utc).isoformat()
            changed = True
            had_error = True
            print(f"ERROR {item['id']} ({ch}): {exc}", file=sys.stderr)

    if changed and not args.dry_run:
        queue_data["updated_at"] = datetime.now(timezone.utc).isoformat()
        QUEUE_PATH.write_text(json.dumps(queue_data, ensure_ascii=False, indent=2), encoding="utf-8")

    if had_error:
        sys.exit(1)


if __name__ == "__main__":
    main()
