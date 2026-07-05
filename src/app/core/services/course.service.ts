import {
  Injectable,
} from '@angular/core';

import {
  DataSnapshot,
  get,
  onValue,
  ref,
} from 'firebase/database';

import {
  firebaseDatabase,
} from '../firebase/firebase.config';

import {
  CourseUnit,
  LearningCourse,
  LearningExercise,
  Lesson,
  LessonContext,
  TheorySection,
  VocabularyItem,
} from '../models/course.model';

type FirebaseCollection<T> =
  | Record<string, T>
  | T[];

type FirebaseLesson =
  Omit<
    Lesson,
    'theory' | 'vocabulary' | 'exercises'
  > & {
    theory?: FirebaseCollection<TheorySection>;
    vocabulary?: FirebaseCollection<VocabularyItem>;
    exercises?: FirebaseCollection<LearningExercise>;
  };

type FirebaseUnit =
  Omit<CourseUnit, 'lessons'> & {
    lessons?: FirebaseCollection<FirebaseLesson>;
  };

type FirebaseCourse =
  Omit<LearningCourse, 'units'> & {
    units?: FirebaseCollection<FirebaseUnit>;
  };

@Injectable({
  providedIn: 'root',
})
export class CourseService {
  private readonly database =
    firebaseDatabase;

  observeCourses(
    callback: (
      courses: LearningCourse[]
    ) => void,
    errorCallback?: (
      error: Error
    ) => void
  ): () => void {
    const coursesReference = ref(
      this.database,
      'courses'
    );

    return onValue(
      coursesReference,
      (snapshot: DataSnapshot) => {
        const rawCourses =
          snapshot.val() as
            | Record<string, FirebaseCourse>
            | null;

        const courses = Object
          .entries(rawCourses ?? {})
          .map(
            ([courseId, course]) =>
              this.normalizeCourse(
                courseId,
                course
              )
          )
          .filter(
            (course) => course.published
          )
          .sort(
            (a, b) => a.order - b.order
          );

        callback(courses);
      },
      (error) => {
        console.error(
          'Error al leer los cursos:',
          error
        );

        errorCallback?.(error);
      }
    );
  }

  async getCourse(
    courseId: string
  ): Promise<LearningCourse | null> {
    const courseReference = ref(
      this.database,
      `courses/${courseId}`
    );

    const snapshot =
      await get(courseReference);

    if (!snapshot.exists()) {
      return null;
    }

    return this.normalizeCourse(
      courseId,
      snapshot.val() as FirebaseCourse
    );
  }

  async getLessonContext(
    courseId: string,
    lessonId: string
  ): Promise<LessonContext | null> {
    const course =
      await this.getCourse(courseId);

    if (!course) {
      return null;
    }

    for (const unit of course.units) {
      const lesson = unit.lessons.find(
        (item) => item.id === lessonId
      );

      if (lesson) {
        return {
          course,
          unit,
          lesson,
        };
      }
    }

    return null;
  }

  private normalizeCourse(
    fallbackId: string,
    rawCourse: FirebaseCourse
  ): LearningCourse {
    const units = this
      .collectionEntries(
        rawCourse.units
      )
      .map(
        ([unitId, unit]) =>
          this.normalizeUnit(
            unitId,
            unit
          )
      )
      .sort(
        (a, b) => a.order - b.order
      );

    return {
      ...rawCourse,
      id:
        rawCourse.id ||
        fallbackId,
      units,
    };
  }

  private normalizeUnit(
    fallbackId: string,
    rawUnit: FirebaseUnit
  ): CourseUnit {
    const lessons = this
      .collectionEntries(
        rawUnit.lessons
      )
      .map(
        ([lessonId, lesson]) =>
          this.normalizeLesson(
            lessonId,
            lesson
          )
      )
      .sort(
        (a, b) => a.order - b.order
      );

    return {
      ...rawUnit,
      id:
        rawUnit.id ||
        fallbackId,
      lessons,
    };
  }

  private normalizeLesson(
    fallbackId: string,
    rawLesson: FirebaseLesson
  ): Lesson {
    const theory = this
      .collectionEntries(
        rawLesson.theory
      )
      .map(
        ([sectionId, section]) => ({
          ...section,
          id:
            section.id ||
            sectionId,
        })
      )
      .sort(
        (a, b) => a.order - b.order
      );

    const vocabulary = this
      .collectionEntries(
        rawLesson.vocabulary
      )
      .map(
        ([itemId, item]) => ({
          ...item,
          id:
            item.id ||
            itemId,
        })
      )
      .sort(
        (a, b) => a.order - b.order
      );

    const exercises = this
      .collectionEntries(
        rawLesson.exercises
      )
      .map(
        ([exerciseId, exercise]) => ({
          ...exercise,
          id:
            exercise.id ||
            exerciseId,
        })
      )
      .sort(
        (a, b) => a.order - b.order
      );

    return {
      ...rawLesson,
      id:
        rawLesson.id ||
        fallbackId,
      theory,
      vocabulary,
      exercises,
    };
  }

  private collectionEntries<T>(
    collection:
      | FirebaseCollection<T>
      | undefined
  ): Array<[string, T]> {
    if (!collection) {
      return [];
    }

    if (Array.isArray(collection)) {
      const entries:
        Array<[string, T]> = [];

      collection.forEach(
        (
          item,
          index
        ) => {
          if (item) {
            entries.push([
              String(index),
              item,
            ]);
          }
        }
      );

      return entries;
    }

    return Object.entries(collection);
  }
}
