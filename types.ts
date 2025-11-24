export interface EducationalContent {
  title: string;
  content: string;
  category: 'geology' | 'atmosphere' | 'ecology' | 'general';
}

export enum InteractionMode {
  IDLE = 'IDLE',
  ROTATING = 'ROTATING', // One hand pinch/drag
  ZOOMING = 'ZOOMING'    // Two hands
}

export interface HandVector {
  x: number;
  y: number;
  z: number;
}