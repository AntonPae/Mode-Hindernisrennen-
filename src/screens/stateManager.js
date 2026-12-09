export const State = {
  EDITOR: 'EDITOR',
  BACKGROUND_SELECT: 'BACKGROUND_SELECT',
  TOWN: 'TOWN',
  STORE: 'STORE',
  BANK: 'BANK',
  HOME: 'HOME',
  ICECREAM: 'ICECREAM',
  PETSITTING: 'PETSITTING',
  EVENT: 'EVENT',
  CLINIC: 'CLINIC',
  FLEAMARKET: 'FLEAMARKET',
  STATION: 'STATION',
  COMMUNITY: 'COMMUNITY',
  LEISURE: 'LEISURE',
  GAME: 'GAME'
};

export class StateManager {
  constructor() {
    this.currentState = State.EDITOR;
    this.listeners = [];

    this.editorScreen = document.getElementById('editor-screen');
    this.bgSelectScreen = document.getElementById('bg-select-screen');
    this.townScreen = document.getElementById('town-screen');
    this.storeScreen = document.getElementById('store-screen');
    this.bankScreen = document.getElementById('bank-screen');
    this.homeScreen = document.getElementById('home-screen');
    this.iceCreamScreen = document.getElementById('icecream-screen');
    this.petSittingScreen = document.getElementById('pet-sitting-screen');
    this.eventScreen = document.getElementById('event-screen');
    this.clinicScreen = document.getElementById('clinic-screen');
    this.fleamarketScreen = document.getElementById('fleamarket-screen');
    this.stationScreen = document.getElementById('station-screen');
    this.communityScreen = document.getElementById('community-screen');
    this.leisureScreen = document.getElementById('leisure-screen');
    this.gameScreen = document.getElementById('game-screen');
  }

  setState(newState, payload = {}) {
    this.currentState = newState;
    this.updateUI();
    this.notifyListeners(newState, payload);
  }

  getState() {
    return this.currentState;
  }

  onStateChange(callback) {
    this.listeners.push(callback);
  }

  notifyListeners(state, payload) {
    this.listeners.forEach(cb => cb(state, payload));
  }

  updateUI() {
    if (this.editorScreen) this.editorScreen.classList.add('hidden');
    if (this.bgSelectScreen) this.bgSelectScreen.classList.add('hidden');
    if (this.townScreen) this.townScreen.classList.add('hidden');
    if (this.storeScreen) this.storeScreen.classList.add('hidden');
    if (this.bankScreen) this.bankScreen.classList.add('hidden');
    if (this.homeScreen) this.homeScreen.classList.add('hidden');
    if (this.iceCreamScreen) this.iceCreamScreen.classList.add('hidden');
    if (this.petSittingScreen) this.petSittingScreen.classList.add('hidden');
    if (this.eventScreen) this.eventScreen.classList.add('hidden');
    if (this.clinicScreen) this.clinicScreen.classList.add('hidden');
    if (this.fleamarketScreen) this.fleamarketScreen.classList.add('hidden');
    if (this.stationScreen) this.stationScreen.classList.add('hidden');
    if (this.communityScreen) this.communityScreen.classList.add('hidden');
    if (this.leisureScreen) this.leisureScreen.classList.add('hidden');
    if (this.gameScreen) this.gameScreen.classList.add('hidden');

    if (this.editorScreen) this.editorScreen.classList.remove('active');
    if (this.bgSelectScreen) this.bgSelectScreen.classList.remove('active');
    if (this.townScreen) this.townScreen.classList.remove('active');
    if (this.storeScreen) this.storeScreen.classList.remove('active');
    if (this.bankScreen) this.bankScreen.classList.remove('active');
    if (this.homeScreen) this.homeScreen.classList.remove('active');
    if (this.iceCreamScreen) this.iceCreamScreen.classList.remove('active');
    if (this.petSittingScreen) this.petSittingScreen.classList.remove('active');
    if (this.eventScreen) this.eventScreen.classList.remove('active');
    if (this.clinicScreen) this.clinicScreen.classList.remove('active');
    if (this.fleamarketScreen) this.fleamarketScreen.classList.remove('active');
    if (this.stationScreen) this.stationScreen.classList.remove('active');
    if (this.communityScreen) this.communityScreen.classList.remove('active');
    if (this.leisureScreen) this.leisureScreen.classList.remove('active');
    if (this.gameScreen) this.gameScreen.classList.remove('active');

    switch (this.currentState) {
      case State.EDITOR:
        if (this.editorScreen) {
          this.editorScreen.classList.remove('hidden');
          this.editorScreen.classList.add('active');
        }
        break;
      case State.BACKGROUND_SELECT:
        if (this.bgSelectScreen) {
          this.bgSelectScreen.classList.remove('hidden');
          this.bgSelectScreen.classList.add('active');
        }
        break;
      case State.TOWN:
        if (this.townScreen) {
          this.townScreen.classList.remove('hidden');
          this.townScreen.classList.add('active');
        }
        break;
      case State.STORE:
        if (this.storeScreen) {
          this.storeScreen.classList.remove('hidden');
          this.storeScreen.classList.add('active');
        }
        break;
      case State.BANK:
        if (this.bankScreen) {
          this.bankScreen.classList.remove('hidden');
          this.bankScreen.classList.add('active');
        }
        break;
      case State.HOME:
        if (this.homeScreen) {
          this.homeScreen.classList.remove('hidden');
          this.homeScreen.classList.add('active');
        }
        break;
      case State.ICECREAM:
        if (this.iceCreamScreen) {
          this.iceCreamScreen.classList.remove('hidden');
          this.iceCreamScreen.classList.add('active');
        }
        break;
      case State.PETSITTING:
        if (this.petSittingScreen) {
          this.petSittingScreen.classList.remove('hidden');
          this.petSittingScreen.classList.add('active');
        }
        break;
      case State.EVENT:
        if (this.eventScreen) {
          this.eventScreen.classList.remove('hidden');
          this.eventScreen.classList.add('active');
        }
        break;
      case State.CLINIC:
        if (this.clinicScreen) {
          this.clinicScreen.classList.remove('hidden');
          this.clinicScreen.classList.add('active');
        }
        break;
      case State.FLEAMARKET:
        if (this.fleamarketScreen) {
          this.fleamarketScreen.classList.remove('hidden');
          this.fleamarketScreen.classList.add('active');
        }
        break;
      case State.STATION:
        if (this.stationScreen) {
          this.stationScreen.classList.remove('hidden');
          this.stationScreen.classList.add('active');
        }
        break;
      case State.COMMUNITY:
        if (this.communityScreen) {
          this.communityScreen.classList.remove('hidden');
          this.communityScreen.classList.add('active');
        }
        break;
      case State.LEISURE:
        if (this.leisureScreen) {
          this.leisureScreen.classList.remove('hidden');
          this.leisureScreen.classList.add('active');
        }
        break;
      case State.GAME:
        if (this.gameScreen) {
          this.gameScreen.classList.remove('hidden');
          this.gameScreen.classList.add('active');
        }
        break;
    }
  }
}
