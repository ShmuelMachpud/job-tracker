import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { Router } from '@angular/router';

import {
  ApplicationFormDialog,
  ApplicationFormDialogData,
  ApplicationFormDialogResult,
} from '../../applications/components/application-form-dialog/application-form-dialog';
import { CatalogDialogs } from '../../catalogs/state/catalog-dialogs';
import { prefillParamsFromUrl } from '../../activities/logic/activity-prefill';
import {
  PersonFormDialog,
  PersonFormDialogData,
  PersonFormDialogResult,
} from '../../people/components/person-form-dialog/person-form-dialog';

/**
 * כפתור ה"+" בסרגל העליון: הוספה של משרה, אדם, ארגון או פעולה, מכל מסך.
 * משרה ואדם חדשים נפתחים בעמוד שלהם מיד אחרי השמירה. פעולה נרשמת בעמוד הפעולות,
 * ומתוך עמוד של אדם, משרה או ארגון הטופס שם כבר ממולא בו.
 */
@Component({
  imports: [MatButtonModule, MatIconModule, MatMenuModule],
  selector: 'app-quick-add',
  styleUrl: './quick-add.scss',
  templateUrl: './quick-add.html',
})
export class QuickAdd {
  private readonly dialog = inject(MatDialog);
  private readonly catalogDialogs = inject(CatalogDialogs);
  private readonly router = inject(Router);

  protected addJob(): void {
    this.dialog
      .open<ApplicationFormDialog, ApplicationFormDialogData, ApplicationFormDialogResult>(
        ApplicationFormDialog,
        { data: { application: null }, width: '640px', maxWidth: '95vw' },
      )
      .afterClosed()
      .subscribe((result) => {
        if (result?.kind === 'created') {
          this.router.navigate(['/jobs', result.application.id]);
        }
      });
  }

  protected addPerson(): void {
    this.dialog
      .open<PersonFormDialog, PersonFormDialogData, PersonFormDialogResult>(PersonFormDialog, {
        data: { person: null },
        width: '640px',
        maxWidth: '95vw',
      })
      .afterClosed()
      .subscribe((result) => {
        if (result?.kind === 'created') {
          this.router.navigate(['/people', result.person.id]);
        }
      });
  }

  /** בעמוד של חברות השמה, ארגון חדש מוצע כחברת השמה. בכל מקום אחר, כחברה. */
  protected addOrganization(): void {
    const type = this.router.url.startsWith('/agencies') ? 'agency' : 'employer';
    this.catalogDialogs.organization(null, type).subscribe();
  }

  protected addActivity(): void {
    this.router.navigate(['/activities'], {
      queryParams: prefillParamsFromUrl(this.router.url),
    });
  }
}
