import {
  Component,
} from '@angular/core';
import {
  IonApp,
  IonRouterOutlet,
} from '@ionic/angular/standalone';
import {
  addIcons,
} from 'ionicons';
import {
  arrowBackOutline,
  arrowForwardOutline,
  bookOutline,
  bulbOutline,
  calendarOutline,
  cameraOutline,
  checkmarkCircleOutline,
  checkmarkOutline,
  chevronForwardOutline,
  closeCircleOutline,
  closeOutline,
  codeSlashOutline,
  desktopOutline,
  diamondOutline,
  flameOutline,
  giftOutline,
  hardwareChipOutline,
  heartOutline,
  homeOutline,
  informationCircleOutline,
  languageOutline,
  listOutline,
  lockClosedOutline,
  logInOutline,
  logOutOutline,
  logoGoogle,
  mailOutline,
  personAddOutline,
  personCircleOutline,
  personOutline,
  playCircleOutline,
  playOutline,
  readerOutline,
  refreshOutline,
  ribbonOutline,
  saveOutline,
  schoolOutline,
  settingsOutline,
  shieldCheckmarkOutline,
  sparklesOutline,
  starOutline,
  statsChartOutline,
  terminalOutline,
  timeOutline,
  trophyOutline,
  volumeHighOutline,
  volumeLowOutline,
  wifiOutline,
} from 'ionicons/icons';

import {
  LifeRecoveryService,
} from './core/services/life-recovery.service';

@Component({
  selector: 'app-root',
  standalone: true,
  templateUrl: 'app.component.html',
  imports: [
    IonApp,
    IonRouterOutlet,
  ],
})
export class AppComponent {
  constructor(
    lifeRecoveryService:
      LifeRecoveryService
  ) {
    addIcons({
      arrowBackOutline,
      arrowForwardOutline,
      bookOutline,
      bulbOutline,
      calendarOutline,
      cameraOutline,
      checkmarkCircleOutline,
      checkmarkOutline,
      chevronForwardOutline,
      closeCircleOutline,
      closeOutline,
      codeSlashOutline,
      desktopOutline,
      diamondOutline,
      flameOutline,
      giftOutline,
      hardwareChipOutline,
      heartOutline,
      homeOutline,
      informationCircleOutline,
      languageOutline,
      listOutline,
      lockClosedOutline,
      logInOutline,
      logOutOutline,
      logoGoogle,
      mailOutline,
      personAddOutline,
      personCircleOutline,
      personOutline,
      playCircleOutline,
      playOutline,
      readerOutline,
      refreshOutline,
      ribbonOutline,
      saveOutline,
      schoolOutline,
      settingsOutline,
      shieldCheckmarkOutline,
      sparklesOutline,
      starOutline,
      statsChartOutline,
      terminalOutline,
      timeOutline,
      trophyOutline,
      volumeHighOutline,
      volumeLowOutline,
      wifiOutline,
    });

    lifeRecoveryService.start();
  }
}
