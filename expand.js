/*
 * SingleFile user script: expand collapsed text before the page is saved.
 *
 * Hooked into SingleFile's user-script event API:
 *   https://github.com/gildas-lormeau/SingleFile/wiki/How-to-execute-a-user-script-before-a-page-is-saved
 *
 * Product Hunt renders the product description and long comments with a CSS
 * line clamp plus a "see more" / "Show more" button. The text is already in
 * the DOM, so this is mostly cosmetic - but it makes the archived page read
 * the way a visitor who expanded everything would see it.
 *
 * The "Show more" button of the Launch Team block (class `min-w-36`) opens a
 * modal, so it is skipped on purpose.
 *
 * Expanding turns the toggle into a dead "see less" / "Show less" button once
 * the page scripts are stripped. SingleFile's deferred-content pass makes the
 * page re-render those toggles after this handler returns, so they are removed
 * from the finished file by tidy.py.
 */
(() => {
  if (window.top !== window) {
    return;
  }

  dispatchEvent(new CustomEvent("single-file-user-script-init"));

  const EXPAND_LABELS = new Set(["see more", "show more"]);
  const SKIP_CLASS = /(^|\s)min-w-36(\s|$)/;
  const clickedNodes = new WeakSet();
  const ROUNDS = 8;
  const SETTLE_MS = 300;

  const label = element => (element.textContent || "").trim().toLowerCase();

  const isVisible = element => {
    const style = getComputedStyle(element);
    return style.display !== "none" && style.visibility !== "hidden";
  };

  const clickExpanders = () => {
    let count = 0;
    for (const button of document.querySelectorAll("button")) {
      const text = label(button);
      if (!EXPAND_LABELS.has(text)) continue;
      if (SKIP_CLASS.test(String(button.className || ""))) continue;
      if (clickedNodes.has(button)) continue;
      if (!isVisible(button)) continue;
      clickedNodes.add(button);
      button.click();
      count++;
      console.log(`[ph-archive] expanded: "${text}"`);
    }
    return count;
  };

  addEventListener("single-file-on-before-capture-request", async event => {
    event.preventDefault();
    try {
      for (let round = 0; round < ROUNDS; round++) {
        if (!clickExpanders()) break;
        await new Promise(resolve => setTimeout(resolve, SETTLE_MS));
      }
      // let the last expansion re-layout before SingleFile reads the page
      await new Promise(resolve => setTimeout(resolve, SETTLE_MS));
    } finally {
      dispatchEvent(new CustomEvent("single-file-on-before-capture-response"));
    }
  });
})();
