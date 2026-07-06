// اختبار دخاني: يحاكي main.tsx بالكامل (i18n + App) ويرندر مسار /admin
// لكشف أي خطأ Runtime يسبب الصفحة البيضاء
import { describe, it } from "vitest";
import { render } from "@testing-library/react";
import "../i18n"; // نفس ما يفعله main.tsx — لو انكسر التهيئة ينكشف هنا
import App from "../App";

describe("App smoke", () => {
  it("renders landing (/) without crashing", () => {
    window.history.pushState({}, "", "/");
    render(<App />);
  });

  it("renders /admin route without crashing", () => {
    window.history.pushState({}, "", "/admin");
    render(<App />);
  });

  it("renders /auth route without crashing", () => {
    window.history.pushState({}, "", "/auth");
    render(<App />);
  });
});
