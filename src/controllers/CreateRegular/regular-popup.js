import '@components/color-button';
import '@styles/popup-variables.css';
import { SignalWatcher } from '@lit-labs/signals';
import { css, html, LitElement } from 'lit';
import '../../components/popups/template-popup';
import { appActions, settings } from '../../store/appState';

class RegularPopup extends SignalWatcher(LitElement) {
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
      width: 2rem;
    }

    input {
      height: var(--popup-input-height);
      width: var(--popup-input-width);
      border-radius: var(--popup-input-border-radius);
      display: inline;
      width: 60%;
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

    #hello {
      height: 3em;
      width: 100%;
      display: flex;
      justify-content: center;
    }

    .clickable {
      cursor: pointer;
      padding: 10px;
      padding-top: 1em;
    }
  `;



  render() {
    const points = settings.get().numberOfRegularPoints;
    return html`
      <template-popup>
        <h2 slot="title">Construire un polygone régulier</h2>
        <div slot="body" id="body">
          <label for="settings_divide_number_of_parts"
            >Construire un polygone à ${points} cotés
          </label>
          <div id="hello">
            <div class="clickable" @click="${this.decrementNumberOfPoints}">
              -
            </div>
            <input
              id="myRange"
              type="range"
              min="3"
              max="20"
              value="${points}"
              list="level"
              @input="${this.changeNumberOfPoints}"
            />
            <datalist id="level">
              <option value="3" label="3">3</option>
              <option value="4" label="4">4</option>
              <option value="5" label="5">5</option>
              <option value="6" label="6">6</option>
              <option value="7" label="7">7</option>
              <option value="8" label="8">8</option>
              <option value="9" label="9">9</option>
              <option value="10" label="10">10</option>
              <option value="11" label="11">11</option>
              <option value="12" label="12">12</option>
              <option value="13" label="13">13</option>
              <option value="14" label="14">14</option>
              <option value="15" label="15">15</option>
              <option value="16" label="16">16</option>
              <option value="17" label="17">17</option>
              <option value="18" label="18">18</option>
              <option value="19" label="19">19</option>
              <option value="20" label="20">20</option>
            </datalist>
            <div class="clickable" @click="${this.incrementNumberOfPoints}">
              +
            </div>
          </div>
        </div>

        <div slot="footer">
          <color-button
            @click="${() =>
        window.dispatchEvent(new CustomEvent('close-popup'))}"
            innerText="Ok"
            backgroundColor="${getComputedStyle(
          document.documentElement,
        ).getPropertyValue('--theme-color')}"
          ></color-button>
        </div>
      </template-popup>
    `;
  }

  changeNumberOfPoints(event) {
    const numberOfRegularPoints = parseInt(event.target.value);
    appActions.updateSettings({ numberOfRegularPoints });
  }

  decrementNumberOfPoints() {
    const currentPoints = settings.get().numberOfRegularPoints;
    if (currentPoints === 3) return;
    appActions.updateSettings({ numberOfRegularPoints: currentPoints - 1 });
  }

  incrementNumberOfPoints() {
    const currentPoints = settings.get().numberOfRegularPoints;
    if (currentPoints === 20) return;
    appActions.updateSettings({ numberOfRegularPoints: currentPoints + 1 });
  }

  submit() {
    appActions.setActiveTool('createRegularPolygon');
    appActions.setCurrentStep('drawFirstPoint');
  }

  close() {
    this.remove();
  }

  submitAndClose() {
    this.submit();
    this.close();
  }
}
customElements.define('regular-popup', RegularPopup);
