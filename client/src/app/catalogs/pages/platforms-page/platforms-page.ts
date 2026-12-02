import { Component, computed, inject, OnInit } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';

import { ApplicationsStore } from '../../../applications/state/applications-store';
import { AppShell } from '../../../layout/app-shell/app-shell';
import {
  CatalogColumn,
  CatalogRow,
  CatalogTable,
} from '../../components/catalog-table/catalog-table';
import { countJobsBy, detachWarning, NO_JOBS } from '../../logic/catalog-summary';
import { PLATFORM_TEMPLATE_LABELS } from '../../models/catalog';
import { CatalogDialogs } from '../../state/catalog-dialogs';
import { PlatformsStore } from '../../state/catalog-store';

/** הפלטפורמות שבהן מוצאים משרות, וכמה כל אחת הביאה. לחיצה על שורה פותחת עריכה. */
@Component({
  imports: [AppShell, CatalogTable, MatButtonModule, MatIconModule, MatProgressBarModule],
  selector: 'app-platforms-page',
  styleUrl: '../catalog-list.scss',
  templateUrl: './platforms-page.html',
})
export class PlatformsPage implements OnInit {
  protected readonly store = inject(PlatformsStore);
  private readonly applications = inject(ApplicationsStore);
  private readonly dialogs = inject(CatalogDialogs);

  protected readonly columns: CatalogColumn[] = [
    { key: 'jobs', label: 'משרות' },
    { key: 'interviewed', label: 'הגיעו לראיון' },
    { key: 'status', label: 'מצב' },
  ];

  private readonly jobCounts = computed(() =>
    countJobsBy(this.applications.applications(), 'platformId'),
  );

  /** הפעילות קודם, ובתוך כל קבוצה לפי שם. */
  protected readonly rows = computed<CatalogRow[]>(() =>
    [...this.store.all()]
      .sort((a, b) => Number(b.isActive) - Number(a.isActive))
      .map((platform) => {
        const count = this.jobCounts().get(platform.id) ?? NO_JOBS;
        return {
          id: platform.id,
          name: platform.name,
          subtitle: PLATFORM_TEMPLATE_LABELS[platform.template],
          muted: !platform.isActive,
          values: {
            jobs: count.total === 0 ? null : String(count.total),
            interviewed:
              count.total === 0
                ? null
                : `${count.interviewed} (${percent(count.interviewed, count.total)})`,
            status: platform.isActive ? 'פעילה' : 'לא פעילה',
          },
        };
      }),
  );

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
    const jobs = this.jobCounts().get(platform.id)?.total ?? 0;
    this.dialogs
      .platform(platform, detachWarning(jobs, 0, 'ממנה') ?? undefined)
      .subscribe((result) => {
        if (result === 'deleted') {
          this.applications.detach('platformId', platform.id);
        }
      });
  }
}

function percent(part: number, total: number): string {
  return `${Math.round((part / total) * 100)}%`;
}
