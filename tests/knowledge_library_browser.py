"""Run with Playwright installed and TEST_URL pointing at the Java frontend."""

import os
import re

from playwright.sync_api import expect, sync_playwright


def test_failed_upload_is_visible_without_reopening():
    documents = []

    def handle_api(route):
        path = route.request.url
        if path.endswith("/knowledge-bases"):
            data = [{"id": "1", "name": "Spring AI", "description": None}]
        elif path.endswith("/1/documents"):
            if route.request.method == "POST":
                documents.append({
                    "id": "2", "knowledgeBaseId": "1", "title": "解析失败的笔记",
                    "sourceName": "failed.md", "fileSize": 100, "status": "failed",
                    "failureReason": "模拟解析失败", "chunkCount": 0,
                })
                route.fulfill(status=422, json={"detail": "模拟解析失败"})
                return
            data = documents
        else:
            data = {"items": [], "offset": 0, "limit": 30, "hasMore": False}
        route.fulfill(json={"code": 0, "data": data, "message": "ok"})

    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(
            headless=True, channel=os.environ.get("PLAYWRIGHT_CHANNEL"),
        )
        page = browser.new_page(viewport={"width": 390, "height": 844})
        page.route("**/api/**", handle_api)
        page.goto(os.environ.get("TEST_URL", "http://localhost:5174"))
        page.wait_for_load_state("networkidle")
        trigger = page.get_by_role("button", name=re.compile("资料库"))
        trigger.click()
        dialog = page.get_by_role("dialog", name="学习资料库")
        expect(dialog.get_by_text("这个知识库还没有文档。")).to_be_visible()
        dialog.locator('input[type="file"]').set_input_files(
            {"name": "failed.md", "mimeType": "text/markdown", "buffer": b"# failed"},
        )
        expect(dialog.get_by_role("alert")).to_contain_text("上传失败")
        expect(dialog.get_by_text("解析失败的笔记")).to_be_visible()
        expect(dialog.get_by_text("处理失败", exact=True)).to_be_visible()
        page.keyboard.press("Escape")
        expect(trigger).to_be_focused()
        browser.close()


if __name__ == "__main__":
    test_failed_upload_is_visible_without_reopening()
