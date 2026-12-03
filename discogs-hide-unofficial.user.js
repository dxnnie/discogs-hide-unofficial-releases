// ==UserScript==
// @name         Discogs: Hide Unofficial Releases
// @namespace    local.discogs.hide-unofficial
// @version      1.0.3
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

  function collectReleaseLinks(node) {
    if (!(node instanceof Element)) return [];

    const links = node instanceof HTMLAnchorElement ? [node] : [];
    links.push(...node.querySelectorAll('a[href]'));
    return links.filter(isReleaseLink);
  }

  function updateNotice(container) {
    const hiddenCount = container.querySelectorAll(`[${hiddenAttribute}="true"]`).length;
    let notice = container.querySelector(`[${noticeAttribute}="true"]`);

    if (!notice) {
      const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
      let anchor = null;
      while (walker.nextNode()) {
        const countText = walker.currentNode.textContent.trim();
        if (/\b\d[\d,]*\s+versions?\b/i.test(countText)
          || /\b\d[\d,]*\s+of\s+\d[\d,]*\s+results?\b/i.test(countText)) {
          anchor = walker.currentNode;
          break;
        }
      }
      anchor ??= [...container.querySelectorAll('h1, h2, h3, h4, [role="heading"]')]
        .find((element) => element.textContent.trim() === 'Versions');
      if (!anchor) return;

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

  function filterVersions(container, roots = [container]) {
    const releaseLinks = roots.flatMap(collectReleaseLinks);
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
    const observer = new MutationObserver((records) => {
      const addedNodes = [];
      let versionListChanged = false;

      for (const record of records) {
        for (const node of record.addedNodes) {
          if (collectReleaseLinks(node).length > 0) {
            addedNodes.push(node);
            versionListChanged = true;
          }
        }
        for (const node of record.removedNodes) {
          if (collectReleaseLinks(node).length > 0) versionListChanged = true;
        }
      }

      if (!versionListChanged) return;
      if (addedNodes.length > 0) filterVersions(container, addedNodes);
      else updateNotice(container);
    });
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
