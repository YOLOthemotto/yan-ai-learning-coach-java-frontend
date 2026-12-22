"""Run against a frontend preview with TEST_URL and optional PLAYWRIGHT_CHANNEL."""

import os
from datetime import datetime

from playwright.sync_api import expect, sync_playwright


def test_calendar_range_and_clear():
    def handle_api(route):
        data = [] if "study-plans" in route.request.url else {"items": [], "hasMore": False}
        route.fulfill(json={"code": 0, "data": data, "message": "ok"})

    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel=os.environ.get("PLAYWRIGHT_CHANNEL"))
        page = browser.new_page(viewport={"width": 1512, "height": 768})
        page.clock.set_fixed_time(datetime(2026, 12, 22, 12))
        page.route("**/api/**", handle_api)
        page.goto(os.environ["TEST_URL"], wait_until="networkidle")
        page.get_by_role("button", name="学习计划", exact=True).click()
        period, task = page.locator(".study-date-trigger").first, page.locator(".study-date-trigger").nth(1)
        panel = page.locator(".date-popover")
        period.click()
        panel.get_by_text("14 天", exact=True).click()
        expect(period).to_contain_text("2027年1月4日")
        period.click()
        expect(panel).to_be_visible()
        overflow = panel.evaluate("el => el.scrollHeight - el.clientHeight")
        painted = panel.locator("[data-hidden]").evaluate_all("""cells => cells.filter(cell => {
          const style = getComputedStyle(cell)
          return style.backgroundImage !== 'none' || style.backgroundColor !== 'rgba(0, 0, 0, 0)'
        }).map(cell => cell.dataset.day)""")
        assert not overflow and not painted, (overflow, painted)
        panel.get_by_role("button", name="下一个月").click()
        expect(panel.locator('[data-day="2027-01-04"]')).to_have_attribute("aria-selected", "true")
        expect(panel).to_be_visible()
        assert panel.evaluate("el => el.scrollHeight === el.clientHeight")
        page.keyboard.press("Escape")
        task.click()
        panel.locator('[data-day="2026-12-23"] button').click()
        clear_task = page.get_by_role("button", name="清空安排日期")
        page.mouse.move(0, 0)
        period.focus()
        expect(clear_task).to_have_css("opacity", "0")
        task.hover()
        expect(clear_task).to_have_css("opacity", "1")
        clear_task.click()
        expect(task).to_contain_text("选择日期")
        expect(panel).not_to_be_visible()
        period.focus()
        page.keyboard.press("Tab")
        expect(page.get_by_role("button", name="清空学习周期")).to_be_focused()
        page.keyboard.press("Enter")
        expect(period).to_contain_text("选择开始和截止日期")
        expect(task).to_be_disabled()
        browser.close()


if __name__ == "__main__":
    test_calendar_range_and_clear()
