import { HttpClient } from '@angular/common/http';
import { inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { CatalogItem } from '../models/catalog';

/** פנייה לשרת עבור רשימה מנוהלת. אותם נתיבים לכל הרשימות, רק הכתובת שונה. */
export class CatalogApi<T extends CatalogItem, TRequest> {
  private readonly http = inject(HttpClient);
  private readonly baseUrl: string;

  constructor(path: string) {
    this.baseUrl = `${environment.apiBaseUrl}/${path}`;
  }

  getAll(): Observable<T[]> {
    return this.http.get<T[]>(this.baseUrl);
  }

  create(request: TRequest): Observable<T> {
    return this.http.post<T>(this.baseUrl, request);
  }

  update(id: string, request: TRequest): Observable<T> {
    return this.http.put<T>(`${this.baseUrl}/${id}`, request);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
