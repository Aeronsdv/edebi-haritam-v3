import { MarkerCategory } from '@prisma/client';

export interface Marker {
  id: string;
  title: string;
  description: string;
  lat: number;
  lng: number;
  category: MarkerCategory;
  image?: string;
}

export interface RawRoute {
  id: string;
  name: string;
  description: string;
  views: number;
  markers: string[]; // Array of marker IDs
}

export interface Route {
  id: string;
  name: string;
  description: string;
  views: number;
  markers: Marker[]; // Array of Marker objects
}
