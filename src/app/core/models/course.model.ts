export type ExerciseType =
  | 'multiple-choice'
  | 'select-hanzi'
  | 'listen-choice'
  | 'order-words'
  | 'translate';

export interface TheorySection {
  id: string;
  title: string;
  content: string;
  exampleChinese: string;
  examplePinyin: string;
  exampleSpanish: string;
  order: number;
}

export interface VocabularyItem {
  id: string;
  hanzi: string;
  pinyin: string;
  translation: string;
  category: string;
  exampleChinese: string;
  examplePinyin: string;
  exampleSpanish: string;
  order: number;
}

export interface LearningExercise {
  id: string;
  type: ExerciseType;
  instruction: string;
  question: string;
  audioText?: string;
  options?: string[];
  tokens?: string[];
  correctAnswer: string;
  acceptedAnswers?: string[];
  explanation: string;
  order: number;
}

export interface Lesson {
  id: string;
  title: string;
  chineseTitle: string;
  pinyin: string;
  description: string;
  order: number;
  estimatedMinutes: number;
  xpReward: number;
  coinReward: number;
  unlockedByDefault: boolean;
  theory: TheorySection[];
  vocabulary: VocabularyItem[];
  exercises: LearningExercise[];
}

export interface CourseUnit {
  id: string;
  title: string;
  chineseTitle: string;
  description: string;
  order: number;
  lessons: Lesson[];
}

export interface LearningCourse {
  id: string;
  title: string;
  chineseTitle: string;
  description: string;
  level: string;
  icon: string;
  order: number;
  published: boolean;
  totalLessons: number;
  units: CourseUnit[];
}

export interface LessonContext {
  course: LearningCourse;
  unit: CourseUnit;
  lesson: Lesson;
}
