import {
  Component,
  EventEmitter,
  Input,
  Output,
} from '@angular/core';

import {
  IonCard,
  IonCardContent,
  IonIcon,
} from '@ionic/angular/standalone';

import {
  Lesson,
} from '../../../core/models/course.model';

@Component({
  selector: 'app-lesson-card',
  standalone: true,
  templateUrl:
    './lesson-card.component.html',
  styleUrls: [
    './lesson-card.component.scss',
  ],
  imports: [
    IonCard,
    IonCardContent,
    IonIcon,
  ],
})
export class LessonCardComponent {
  @Input({
    required: true,
  })
  lesson!: Lesson;

  @Input()
  locked = false;

  @Input()
  completed = false;

  @Input()
  bestScore = 0;

  @Output()
  lessonSelected =
    new EventEmitter<Lesson>();

  selectLesson(): void {
    if (this.locked) {
      return;
    }

    this.lessonSelected.emit(
      this.lesson
    );
  }
}
