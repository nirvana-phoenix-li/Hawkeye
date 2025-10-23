export interface RouteEvent {
  id: string;
  route: string;
  date: string;
  time: string;
  timestamp: number;
  description?: string;
  category?: string;
}

export interface TimelineGroup {
  date: string;
  events: RouteEvent[];
}


