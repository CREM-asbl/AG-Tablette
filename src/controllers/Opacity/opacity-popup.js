import '@components/color-button';
import '@styles/popup-variables.css';
import { SignalWatcher } from '@lit-labs/signals';
import { css, html, LitElement } from 'lit';
import { appActions, settings } from '../../store/appState';

class OpacityPopup extends SignalWatcher(LitElement) {
  constructor() {
    super();

    window.addEventListener(
      'close-popup',
      () => {
        this.submitAndClose();
      },
      {
        once: true,
      },
    );

    // Réactif via SignalWatcher : render() relit le signal `settings`.
  }

  static styles = css`
    .field {
      display: var(--popup-field-display);
      align-items: var(--popup-field-align-items);
      padding: var(--popup-field-padding);
      width: var(--popup-field-width);
    }

    select {
      height: var(--popup-select-height);
      width: var(--popup-select-width);
      border-radius: var(--popup-select-border-radius);
    }

    input {
      height: var(--popup-input-height);
      width: var(--popup-input-width);
      border-radius: var(--popup-input-border-radius);
    }

    input[type='checkbox'] {
      height: var(--popup-checkbox-height);
      width: var(--popup-checkbox-width);
    }

    label {
      font-weight: var(--popup-label-font-weight);
      margin: var(--popup-label-margin);
      font-size: var(--popup-label-font-size);
    }
  `;



  render() {
    const opacity = settings.get().shapeOpacity;
    return html`
      <template-popup>
        <h2 slot="title">Opacité</h2>
        <div slot="body" id="body">
          <div class="field">
            <label for="opacity_popup_select">Rendre une figure</label>
            <select
              name="opacity_popup_select"
              id="opacity_popup_select"
              @change="${this.changeOpacity}"
            >
              <option value="0" ?selected="${opacity === 0}">
                transparent
              </option>
              <option value="0.7" ?selected="${opacity === 0.7}">
                semi-transparent
              </option>
              <option value="1" ?selected="${opacity === 1}">opaque</option>
            </select>
          </div>
        </div>

        <div slot="footer">
          <color-button
            @click="${() =>
        window.dispatchEvent(new CustomEvent('close-popup'))}"
            innerText="Ok"
          ></color-button>
        </div>
      </template-popup>
    `;
  }

  changeOpacity(event) {
    const shapeOpacity = parseFloat(event.target.value);
    appActions.updateSettings({ shapeOpacity });
  }

  submit() {
    appActions.setActiveTool('opacity');
    appActions.setCurrentStep('selectObject');
  }

  close() {
    this.remove();
  }

  submitAndClose() {
    this.submit();
    this.close();
  }
}
customElements.define('opacity-popup', OpacityPopup);
