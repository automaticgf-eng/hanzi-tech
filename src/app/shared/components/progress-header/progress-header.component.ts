import {
  Component,
  EventEmitter,
  Input,
  Output,
} from '@angular/core';
import {
  IonButton,
  IonIcon,
} from '@ionic/angular/standalone';

@Component({
  selector: 'app-progress-header',
  standalone: true,
  templateUrl: './progress-header.component.html',
  styleUrls: ['./progress-header.component.scss'],
  imports: [
    IonButton,
    IonIcon,
  ],
})
export class ProgressHeaderComponent {
  @Input() lives = 5;
  @Input() nextLifeText = '';
  @Input() coins = 0;
  @Input() xp = 0;
  @Input() streak = 0;
  @Input() avatarUrl = '';

  @Output()
  profileClick = new EventEmitter<void>();

  openProfile(): void {
    this.profileClick.emit();
  }
}
