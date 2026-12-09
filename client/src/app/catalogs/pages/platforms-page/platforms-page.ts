import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';

import { ApplicationsStore } from '../../../applications/state/applications-store';
import { SortState } from '../../../common/logic/sorting';
import { AppShell } from '../../../layout/app-shell/app-shell';
import { CatalogTable } from '../../components/catalog-table/catalog-table';
import {
  countLabel,
  detachWarning,
  NO_PLATFORM_STATS,
  responseRate,
  sortRows,
  statsByPlatform,
} from '../../logic/catalog-summary';
import { PLATFORM_TEMPLATE_LABELS } from '../../models/catalog';
import { CatalogColumn, CatalogRow } from '../../models/catalog-row';
import { CatalogDialogs } from '../../state/catalog-dialogs';
import { PlatformsStore } from '../../state/catalog-store';

/**
 * טבלת השוואה בין הפלטפורמות: כמה משרות כל אחת הביאה, וכמה מהן התקדמו.
 * הלא פעילות מוסתרות כברירת מחדל. לחיצה על שורה פותחת עריכה.
 */
@Component({
  imports: [
    AppShell,
    CatalogTable,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    MatSlideToggleModule,
  ],
  selector: 'app-platforms-page',
  styleUrl: '../catalog-list.scss',
  templateUrl: './platforms-page.html',
})
export class PlatformsPage implements OnInit {
  protected readonly store = inject(PlatformsStore);
  private readonly applications = inject(ApplicationsStore);
  private readonly dialogs = inject(CatalogDialogs);

  protected readonly showInactive = signal(false);

  /** ברירת המחדל: הפלטפורמה שבה נמצאו הכי הרבה משרות למעלה. */
  protected readonly sort = signal<SortState>({ column: 'found', direction: 'desc' });

  protected readonly columns: CatalogColumn[] = [
    { key: 'template', label: 'תבנית', start: 'asc' },
    { key: 'found', label: 'נמצאו' },
    { key: 'submitted', label: 'הוגשו' },
    { key: 'responses', label: 'תגובות' },
    { key: 'responseRate', label: 'אחוז תגובה' },
    { key: 'interviews', label: 'ראיונות' },
  ];

  private readonly stats = computed(() => statsByPlatform(this.applications.applications()));

  protected readonly inactiveCount = computed(
    () => this.store.all().filter((platform) => !platform.isActive).length,
  );

  protected readonly rows = computed<CatalogRow[]>(() => {
    const rows = this.store
      .all()
      .filter((platform) => platform.isActive || this.showInactive())
      .map((platform) => {
        const stats = this.stats().get(platform.id) ?? NO_PLATFORM_STATS;
        const rate = responseRate(stats);
        return {
          id: platform.id,
          name: platform.name,
          subtitle: platform.isActive ? null : 'לא פעילה',
          muted: !platform.isActive,
          values: {
            template: PLATFORM_TEMPLATE_LABELS[platform.template],
            found: countLabel(stats.found),
            submitted: countLabel(stats.submitted),
            responses: countLabel(stats.responses),
            responseRate: rate === null ? null : `${rate}%`,
            interviews: countLabel(stats.interviews),
          },
          sortValues: {
            template: PLATFORM_TEMPLATE_LABELS[platform.template],
            found: stats.found,
            submitted: stats.submitted,
            responses: stats.responses,
            responseRate: rate,
            interviews: stats.interviews,
          },
        };
      });
    return sortRows(rows, this.sort());
  });

  ngOnInit(): void {
    this.store.ensureLoaded();
    this.applications.ensureLoaded();
  }

  protected add(): void {
    this.dialogs.platform(null).subscribe();
  }

  protected edit(row: CatalogRow): void {
    const platform = this.store.byId().get(row.id);
    if (!platform) {
      return;
    }
    const jobs = this.stats().get(platform.id)?.found ?? 0;
    this.dialogs
      .platform(platform, detachWarning(jobs, 0, 'ממנה') ?? undefined)
      .subscribe((result) => {
        if (result === 'deleted') {
          this.applications.detach('platformId', platform.id);
        }
      });
  }
}
