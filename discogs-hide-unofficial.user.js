// ==UserScript==
// @name         Discogs: Hide Unofficial Releases
// @namespace    local.discogs.hide-unofficial
// @version      1.0.2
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
  const noticeTextAttribute = 'data-discogs-unofficial-notice-text';
  const toggleAttribute = 'data-discogs-unofficial-toggle';
  let showHiddenReleases = false;

  const style = document.createElement('style');
  style.textContent = `
    [${hiddenAttribute}="true"][hidden] { display: none !important; }
    [${noticeAttribute}="true"] { display: inline-flex; align-items: center; gap: 8px; color: #000; font-weight: 400; margin-left: 8px; }
    [${toggleAttribute}="true"] { padding: 2px 6px; color: #000; background: #fff; border: 1px solid #888; cursor: pointer; font: inherit; }
    [${toggleAttribute}="true"]:disabled { cursor: default; opacity: 0.6; }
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
    const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
    let countNode = null;
    while (walker.nextNode()) {
      const countText = walker.currentNode.textContent.trim();
      if (/\b\d[\d,]*\s+versions?\b/i.test(countText)
        || /\b\d[\d,]*\s+of\s+\d[\d,]*\s+results?\b/i.test(countText)) {
        countNode = walker.currentNode;
        break;
      }
    }

    const heading = [...document.querySelectorAll('h1, h2, h3, h4, [role="heading"]')]
      .find((element) => element.textContent.trim() === 'Versions');
    const anchor = countNode ?? heading;
    if (!anchor) return;

    if (!notice) {
      notice = document.createElement('span');
      notice.setAttribute(noticeAttribute, 'true');
      const noticeText = document.createElement('span');
      noticeText.setAttribute(noticeTextAttribute, 'true');
      const toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.setAttribute(toggleAttribute, 'true');
      toggle.addEventListener('click', () => {
        showHiddenReleases = !showHiddenReleases;
        container.querySelectorAll(`[${hiddenAttribute}="true"]`).forEach((row) => {
          row.hidden = !showHiddenReleases;
        });
        updateNotice(container);
      });
      notice.append(noticeText, toggle);
      anchor.after(notice);
    }

    const status = notice.querySelector(`[${noticeTextAttribute}="true"]`);
    const toggle = notice.querySelector(`[${toggleAttribute}="true"]`);
    status.textContent = `${hiddenCount} unofficial release${hiddenCount === 1 ? '' : 's'} ${showHiddenReleases ? 'shown' : 'hidden'}`;
    toggle.textContent = showHiddenReleases ? 'Hide hidden releases' : 'Show hidden releases';
    toggle.disabled = hiddenCount === 0;
    toggle.setAttribute('aria-pressed', String(showHiddenReleases));
  }

  function filterVersions(container) {
    const releaseLinks = [...container.querySelectorAll('a[href]')].filter(isReleaseLink);

    for (const link of releaseLinks) {
      const row = findVersionRow(link, container);
      if (!row || row.hasAttribute(processedAttribute)) continue;

      row.setAttribute(processedAttribute, 'true');
      if (row.textContent.includes(unofficialLabel)) {
        row.setAttribute(hiddenAttribute, 'true');
        row.hidden = !showHiddenReleases;
      }
    }

    updateNotice(container);
  }

  function start() {
    const container = findVersionsContainer();
    if (!container) return false;

    filterVersions(container);
    const observer = new MutationObserver(() => filterVersions(container));
    observer.observe(container, { childList: true, subtree: true, characterData: true });
    return true;
  }

  if (!start()) {
    const observer = new MutationObserver(() => {
      if (start()) observer.disconnect();
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }
})();
