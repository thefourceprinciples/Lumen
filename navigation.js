/* Lumen destination navigation.
   The destination strip is a launcher layer over existing workstations, not a
   replacement for the observatory or the ten archetypes. */
(function attachLumenNavigation(root) {
  'use strict';

  function setActive(destination) {
    const nav = root.document?.getElementById('lumen-destination-nav');
    if (!nav) return;
    for (const button of nav.querySelectorAll('[data-lumen-destination]')) {
      if (button.dataset.lumenDestination === destination) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    }
  }

  function scrollTo(element) {
    if (!element) return false;
    element.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
    return true;
  }

  function activate(destination) {
    const doc = root.document;
    if (!doc) return false;
    switch (destination) {
      case 'observatory':
        setActive(destination);
        return scrollTo(doc.querySelector('main')) || scrollTo(doc.getElementById('avatar-stage'));
      case 'knowledge': {
        setActive(destination);
        const searchButton = doc.getElementById('lumen-search-archive');
        if (searchButton) {
          searchButton.click();
          return true;
        }
        return scrollTo(doc.getElementById('lumen-research-desk'));
      }
      case 'research': {
        setActive(destination);
        const desk = doc.getElementById('lumen-research-desk');
        if (!scrollTo(desk)) return false;
        doc.getElementById('lumen-investigation-question')?.focus();
        return true;
      }
      case 'workbench': {
        setActive(destination);
        if (root.LUMEN_STATE && !root.LUMEN_STATE.allToolsOpen) root.toggleAllTools?.();
        const toolbox = doc.getElementById('workstation-toolbox');
        return scrollTo(toolbox) || scrollTo(doc.querySelector('header'));
      }
      case 'governance':
        setActive(destination);
        if (root.LumenProvenanceHub?.openModal) {
          root.LumenProvenanceHub.openModal();
          return true;
        }
        return scrollTo(doc.querySelector('.panel-left'));
      default:
        return false;
    }
  }

  root.LumenNavigation = Object.freeze({ activate });

  function mount() {
    const nav = root.document?.getElementById('lumen-destination-nav');
    if (!nav || nav.dataset.mounted === 'true') return;
    nav.dataset.mounted = 'true';
    nav.addEventListener('click', event => {
      const button = event.target.closest?.('[data-lumen-destination]');
      if (!button) return;
      activate(button.dataset.lumenDestination);
    });

    const style = root.document.createElement('style');
    style.textContent = `
      #lumen-destination-nav{display:flex;align-items:center;gap:7px;padding:7px 12px;background:rgba(2,8,6,.94);border-bottom:1px solid rgba(52,211,153,.22);overflow-x:auto;overscroll-behavior-x:contain}
      #lumen-destination-nav button{flex:0 0 auto;padding:7px 12px;border:1px solid rgba(52,211,153,.22);border-radius:6px;background:rgba(0,0,0,.24);color:#9fb7aa;font:.68rem var(--font-mono);letter-spacing:.045em;white-space:nowrap}
      #lumen-destination-nav button:hover,#lumen-destination-nav button[aria-current="page"]{color:#a7f3d0;border-color:rgba(110,231,183,.8);background:rgba(16,64,44,.46);box-shadow:inset 0 0 0 1px rgba(110,231,183,.12)}
      #lumen-destination-nav button:focus-visible{outline:2px solid #6ee7b7;outline-offset:2px}
      @media(max-width:760px){#lumen-destination-nav{padding:6px 8px;gap:5px}#lumen-destination-nav button{padding:7px 10px}}
    `;
    root.document.head.appendChild(style);
  }

  if (root.document) {
    if (root.document.readyState === 'loading') root.document.addEventListener('DOMContentLoaded', mount, { once: true });
    else mount();
  }
})(typeof window !== 'undefined' ? window : globalThis);
