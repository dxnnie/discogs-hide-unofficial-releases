// ==UserScript==
// @name         Discogs: Hide Unofficial Releases
// @namespace    local.discogs.hide-unofficial
// @version      1.0.1
// @description  Hides unofficial releases from a Discogs Master release version list.
// @license      MIT
// @match        https://www.discogs.com/master/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==

(() => {
  'use strict';

  const unofficialLabel = 'Unofficial Release';
  const hiddenAttribute = 'data-discogs-unofficial-hidden';
  const processedAttribute = 'data-discogs-unofficial-checked';
  const noticeAttribute = 'data-discogs-unofficial-notice';

  const style = document.createElement('style');
  style.textContent = `
    [${hiddenAttribute}="true"] { display: none !important; }
    [${noticeAttribute}="true"] { color: #000; font-weight: 400; margin-left: 8px; }
  `;
  document.head.append(style);

  function isReleaseLink(element) {
    if (!(element instanceof HTMLAnchorElement)) return false;
    return /\/release\/\d+(?:[-/?#]|$)/.test(new URL(element.href).pathname);
  }

  function getReleaseId(link) {
    return new URL(link.href).pathname.match(/\/release\/(\d+)/)?.[1] ?? null;
  }

  function findVersionsContainer() {
    const headings = [...document.querySelectorAll('h1, h2, h3, h4, [role="heading"]')];
    const heading = headings.find((element) => element.textContent.trim() === 'Versions');
    if (!heading) return null;

    for (let ancestor = heading.parentElement; ancestor; ancestor = ancestor.parentElement) {
      if ([...ancestor.querySelectorAll('a[href]')].some(isReleaseLink)) {
        return ancestor;
      }
      if (ancestor === document.body) break;
    }

    return null;
  }

  function findVersionRow(link, container) {
    const releaseId = getReleaseId(link);
    if (!releaseId) return null;

    let row = link;
    for (let ancestor = link.parentElement; ancestor && ancestor !== container; ancestor = ancestor.parentElement) {
      const releaseIds = new Set(
        [...ancestor.querySelectorAll('a[href]')]
          .filter(isReleaseLink)
          .map(getReleaseId)
          .filter(Boolean),
      );
      if (releaseIds.size > 1) break;
      if (releaseIds.size === 1 && releaseIds.has(releaseId)) row = ancestor;
    }

    return row === link ? link.parentElement : row;
  }

  function updateNotice(container) {
    const hiddenCount = container.querySelectorAll(`[${hiddenAttribute}="true"]`).length;
    let notice = container.querySelector(`[${noticeAttribute}="true"]`);

    if (hiddenCount === 0) {
      notice?.remove();
      return;
    }

    const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
    let countNode = null;
    while (walker.nextNode()) {
      const countText = walker.currentNode.textContent.trim();
      if (/^\d[\d,]*\s+versions?$/i.test(countText)
        || /^\d[\d,]*\s+of\s+\d[\d,]*\s+results?$/i.test(countText)) {
        countNode = walker.currentNode;
        break;
      }
    }
    if (!countNode) return;

    const noticeText = `${hiddenCount} unofficial release${hiddenCount === 1 ? '' : 's'} hidden`;
    if (!notice) {
      notice = document.createElement('span');
      notice.setAttribute(noticeAttribute, 'true');
      countNode.after(notice);
    }
    if (notice.textContent !== noticeText) notice.textContent = noticeText;
  }

  function filterVersions(container) {
    const releaseLinks = [...container.querySelectorAll('a[href]')].filter(isReleaseLink);

    for (const link of releaseLinks) {
      const row = findVersionRow(link, container);
      if (!row || row.hasAttribute(processedAttribute)) continue;

      row.setAttribute(processedAttribute, 'true');
      if (row.textContent.includes(unofficialLabel)) {
        row.setAttribute(hiddenAttribute, 'true');
      }
    }

    updateNotice(container);
  }

  function start() {
    const container = findVersionsContainer();
    if (!container) return false;

    filterVersions(container);
    const observer = new MutationObserver(() => filterVersions(container));
    observer.observe(container, { childList: true, subtree: true });
    return true;
  }

  if (!start()) {
    const observer = new MutationObserver(() => {
      if (start()) observer.disconnect();
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }
})();
