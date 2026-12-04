// ==UserScript==
// @name         Discogs: Hide Unofficial Releases
// @namespace    local.discogs.hide-unofficial
// @version      1.0.6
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
  const noticeAttribute = 'data-discogs-unofficial-notice';
  const noticeTextAttribute = 'data-discogs-unofficial-notice-text';
  const toggleAttribute = 'data-discogs-unofficial-toggle';
  const batchBudgetMs = 10;
  const hiddenRows = new Set();
  let showHiddenReleases = false;

  const style = document.createElement('style');
  style.textContent = `
    [${hiddenAttribute}="true"][hidden] { display: none !important; }
    [${noticeAttribute}="true"] { display: inline-flex; align-items: center; gap: 8px; color: #000; font-weight: 400; margin-left: 8px; }
    [${toggleAttribute}="true"] { padding: 2px 6px; color: #000; background: #fff; border: 1px solid #888; cursor: pointer; font: inherit; }
  `;
  document.head.append(style);

  function isReleaseLink(element) {
    if (!(element instanceof HTMLAnchorElement)) return false;
    return /\/release\/\d+(?:[-/?#]|$)/.test(element.pathname);
  }

  function getReleaseId(link) {
    return link.pathname.match(/\/release\/(\d+)/)?.[1] ?? null;
  }

  function hasReleaseLink(element) {
    const links = element.getElementsByTagName('a');
    for (let i = 0; i < links.length; i++) {
      if (isReleaseLink(links[i])) return true;
    }
    return false;
  }

  function elementHasOtherReleaseId(element, releaseId) {
    if (isReleaseLink(element)) {
      const candidateId = getReleaseId(element);
      if (candidateId && candidateId !== releaseId) return true;
    }

    const links = element.getElementsByTagName('a');
    for (let i = 0; i < links.length; i++) {
      const candidate = links[i];
      if (!isReleaseLink(candidate)) continue;
      const candidateId = getReleaseId(candidate);
      if (candidateId && candidateId !== releaseId) return true;
    }

    return false;
  }

  function findVersionsContainer() {
    const headings = [...document.querySelectorAll('h1, h2, h3, h4, [role="heading"]')];
    const heading = headings.find((element) => element.textContent.trim() === 'Versions');
    if (!heading) return null;

    for (let ancestor = heading.parentElement; ancestor; ancestor = ancestor.parentElement) {
      if (ancestor === document.body) break;
      if (heading.tagName !== 'H1' && ancestor.querySelector('h1')) break;
      if (hasReleaseLink(ancestor)) {
        return { container: ancestor, heading };
      }
    }

    return null;
  }

  function findVersionRow(link, container, heading) {
    const releaseId = getReleaseId(link);
    if (!releaseId) return null;

    let row = link;
    let child = link;
    for (let ancestor = link.parentElement; ancestor && ancestor !== container; ancestor = ancestor.parentElement) {
      if (heading && ancestor.contains(heading)) break;

      let hasOther = false;
      for (const sibling of ancestor.children) {
        if (sibling === child) continue;
        if (elementHasOtherReleaseId(sibling, releaseId)) {
          hasOther = true;
          break;
        }
      }
      if (hasOther) break;

      row = ancestor;
      child = ancestor;
    }

    return row === link ? link.parentElement : row;
  }

  function findEnclosingReleaseLink(node, container, heading) {
    let element = node instanceof Element ? node : node.parentElement;
    while (element && element !== container) {
      if (heading && element.contains(heading)) return null;

      let firstLink = null;
      let firstReleaseId = null;
      let multipleReleaseIds = false;
      const links = element.getElementsByTagName('a');
      for (let i = 0; i < links.length; i++) {
        const candidate = links[i];
        if (!isReleaseLink(candidate)) continue;
        const candidateId = getReleaseId(candidate);
        if (!candidateId) continue;

        if (!firstReleaseId) {
          firstLink = candidate;
          firstReleaseId = candidateId;
        } else if (candidateId !== firstReleaseId) {
          multipleReleaseIds = true;
          break;
        }
      }

      if (multipleReleaseIds) return null;
      if (firstLink) return firstLink;
      element = element.parentElement;
    }

    return null;
  }

  function collectReleaseLinks(node) {
    if (!(node instanceof Element)) return [];

    const links = node instanceof HTMLAnchorElement ? [node] : [];
    const descendants = node.getElementsByTagName('a');
    for (let i = 0; i < descendants.length; i++) {
      links.push(descendants[i]);
    }
    return links.filter(isReleaseLink);
  }

  function evaluateRow(row) {
    if (row.textContent.includes(unofficialLabel)) {
      row.setAttribute(hiddenAttribute, 'true');
      row.hidden = !showHiddenReleases;
      hiddenRows.add(row);
      return;
    }

    if (row.hasAttribute(hiddenAttribute)) {
      row.removeAttribute(hiddenAttribute);
      row.hidden = false;
      hiddenRows.delete(row);
    }
  }

  function updateNotice(container, heading) {
    for (const row of hiddenRows) {
      if (!container.contains(row)) hiddenRows.delete(row);
    }

    const hiddenCount = hiddenRows.size;
    let notice = container.querySelector(`[${noticeAttribute}="true"]`);

    if (hiddenCount === 0) {
      notice?.remove();
      return;
    }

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
      anchor ??= heading;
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
        hiddenRows.forEach((row) => {
          row.hidden = !showHiddenReleases;
        });
        updateNotice(container, heading);
      });
      notice.append(noticeText, toggle);
      anchor.after(notice);
    }

    const status = notice.querySelector(`[${noticeTextAttribute}="true"]`);
    const toggle = notice.querySelector(`[${toggleAttribute}="true"]`);
    const nextStatus = `${hiddenCount} unofficial release${hiddenCount === 1 ? '' : 's'} ${showHiddenReleases ? 'shown' : 'hidden'}`;
    const nextToggle = showHiddenReleases ? 'Hide hidden releases' : 'Show hidden releases';
    const nextPressed = String(showHiddenReleases);

    if (status.textContent !== nextStatus) status.textContent = nextStatus;
    if (toggle.textContent !== nextToggle) toggle.textContent = nextToggle;
    if (toggle.getAttribute('aria-pressed') !== nextPressed) {
      toggle.setAttribute('aria-pressed', nextPressed);
    }
  }

  function start() {
    const found = findVersionsContainer();
    if (!found) return null;

    const { container, heading } = found;
    const pendingLinks = [];
    const queuedLinks = new Set();
    let queueIndex = 0;
    let batchScheduled = false;
    let disposed = false;

    function processBatch() {
      batchScheduled = false;
      if (disposed || !container.isConnected) return;

      const deadline = performance.now() + batchBudgetMs;
      const batchRows = new Set();

      while (queueIndex < pendingLinks.length) {
        const link = pendingLinks[queueIndex++];
        queuedLinks.delete(link);
        if (!container.contains(link)) continue;

        const row = findVersionRow(link, container, heading);
        if (!row || batchRows.has(row)) continue;
        batchRows.add(row);
        evaluateRow(row);

        if (performance.now() >= deadline) break;
      }

      if (queueIndex >= pendingLinks.length) {
        pendingLinks.length = 0;
        queueIndex = 0;
      }
      updateNotice(container, heading);
      scheduleBatch();
    }

    function scheduleBatch() {
      if (disposed || batchScheduled || queueIndex >= pendingLinks.length) return;
      batchScheduled = true;
      if (!document.hidden && typeof window.requestAnimationFrame === 'function') {
        window.requestAnimationFrame(processBatch);
      } else {
        window.setTimeout(processBatch, 0);
      }
    }

    function enqueueLinks(links) {
      for (const link of links) {
        if (queuedLinks.has(link)) continue;
        queuedLinks.add(link);
        pendingLinks.push(link);
      }
      scheduleBatch();
    }

    function isNoticeElement(node) {
      return node instanceof Element && node.hasAttribute(noticeAttribute);
    }

    function isInsideNotice(node) {
      const element = node instanceof Element ? node : node.parentElement;
      return Boolean(element?.closest(`[${noticeAttribute}="true"]`));
    }

    const observer = new MutationObserver((records) => {
      const addedLinks = [];
      let listRemoved = false;

      for (const record of records) {
        if (isInsideNotice(record.target)) continue;

        if (record.type === 'characterData') {
          const link = findEnclosingReleaseLink(record.target, container, heading);
          if (link) addedLinks.push(link);
          continue;
        }

        let addedLinkInRecord = false;
        let hasNonNoticeAddition = false;
        for (const node of record.addedNodes) {
          if (isNoticeElement(node)) continue;
          hasNonNoticeAddition = true;
          const links = collectReleaseLinks(node);
          if (links.length > 0) {
            addedLinks.push(...links);
            addedLinkInRecord = true;
          }
        }

        if (!addedLinkInRecord && hasNonNoticeAddition) {
          const link = findEnclosingReleaseLink(record.target, container, heading);
          if (link) addedLinks.push(link);
        }

        for (const node of record.removedNodes) {
          if (!isNoticeElement(node)) {
            listRemoved = true;
            break;
          }
        }
      }

      enqueueLinks(addedLinks);
      if (listRemoved && hiddenRows.size > 0) {
        updateNotice(container, heading);
      }
    });
    observer.observe(container, { childList: true, subtree: true, characterData: true });
    enqueueLinks(collectReleaseLinks(container));

    return {
      container,
      cleanup() {
        disposed = true;
        observer.disconnect();
        pendingLinks.length = 0;
        queuedLinks.clear();
        hiddenRows.clear();
      },
    };
  }

  let activeInstance = start();
  const rootObserver = new MutationObserver(() => {
    if (activeInstance && activeInstance.container.isConnected) return;
    if (activeInstance) {
      activeInstance.cleanup();
      activeInstance = null;
    }
    activeInstance = start();
  });
  rootObserver.observe(document.body, { childList: true, subtree: true });
})();
