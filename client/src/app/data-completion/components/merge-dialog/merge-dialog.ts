import { Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatRadioModule } from '@angular/material/radio';
import { Observable } from 'rxjs';

import { serverMessage } from '../../../catalogs/components/catalog-form-dialog/catalog-form-dialog';
import { DuplicateSide, MergeRequest } from '../../models/data-completion';
import { DataCompletionStore } from '../../state/data-completion-store';

export interface MergeDialogData {
  kind: 'person' | 'organization';
  first: DuplicateSide;
  second: DuplicateSide;
}

/** true = המיזוג בוצע. */
export type MergeDialogResult = boolean;

/**
 * מיזוג שני אנשים או שני ארגונים: בוחרים מי נשאר, ורואים מה יקרה לפני האישור.
 * המיזוג לא הפיך, ולכן הוא תמיד דרך החלון הזה ולא ישירות מהשורה.
 */
@Component({
  imports: [MatButtonModule, MatDialogModule, MatRadioModule],
  selector: 'app-merge-dialog',
  styleUrl: './merge-dialog.scss',
  templateUrl: './merge-dialog.html',
})
export class MergeDialog {
  protected readonly data = inject<MergeDialogData>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject<MatDialogRef<MergeDialog, MergeDialogResult>>(MatDialogRef);
  private readonly store = inject(DataCompletionStore);

  protected readonly sides = [this.data.first, this.data.second];
  protected readonly keepId = signal(this.data.first.id);

  protected readonly kept = computed(() => this.sides.find((side) => side.id === this.keepId())!);
  protected readonly removed = computed(() =>
    this.sides.find((side) => side.id !== this.keepId())!,
  );

  /** מה עובר מהפריט שנמחק: אצל אדם משרות ופעולות, ואצל ארגון גם האנשים שעובדים בו. */
  protected readonly moved = computed(() =>
    this.data.kind === 'person' ? 'המשרות והפעולות' : 'המשרות, האנשים והפעולות',
  );

  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);

  protected merge(): void {
    const request: MergeRequest = { keepId: this.kept().id, removeId: this.removed().id };
    const merged: Observable<unknown> =
      this.data.kind === 'person'
        ? this.store.mergePeople(request)
        : this.store.mergeOrganizations(request);

    this.saving.set(true);
    this.error.set(null);
    merged.subscribe({
      next: () => this.dialogRef.close(true),
      error: (error: unknown) => {
        this.saving.set(false);
        this.error.set(serverMessage(error) ?? 'המיזוג נכשל. אפשר לנסות שוב.');
      },
    });
  }
}
