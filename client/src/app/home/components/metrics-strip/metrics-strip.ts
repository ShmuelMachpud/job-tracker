import { Component, computed, input } from '@angular/core';

import { ApplicationMetrics } from '../../../applications/logic/application-metrics';

interface Metric {
  label: string;
  value: string;
}

/** פס דק של 4 מספרים בראש המסך הראשי: משרות פעילות, הגשות השבוע, אחוז תגובה, ראיונות. */
@Component({
  selector: 'app-metrics-strip',
  styleUrl: './metrics-strip.scss',
  templateUrl: './metrics-strip.html',
})
export class MetricsStrip {
  readonly metrics = input.required<ApplicationMetrics>();
  readonly submissionsThisWeek = input.required<number>();

  protected readonly items = computed<Metric[]>(() => {
    const m = this.metrics();
    return [
      { label: 'משרות פעילות', value: String(m.active) },
      { label: 'הגשות השבוע', value: String(this.submissionsThisWeek()) },
      { label: 'אחוז תגובה', value: m.responseRate === null ? '-' : `${m.responseRate}%` },
      { label: 'ראיונות', value: String(m.interviewed) },
    ];
  });
}
