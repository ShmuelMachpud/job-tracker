import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { Interaction, InteractionRequest, InteractionResponse } from '../models/interaction';
import { Recruiter } from '../models/recruiter';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class InteractionsApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/interactions`;

  getAll(): Observable<Interaction[]> {
    return this.http.get<Interaction[]>(this.baseUrl);
  }

  create(request: InteractionRequest): Observable<InteractionResponse> {
    return this.http.post<InteractionResponse>(this.baseUrl, request);
  }

  update(id: string, request: InteractionRequest): Observable<InteractionResponse> {
    return this.http.put<InteractionResponse>(`${this.baseUrl}/${id}`, request);
  }

  /** מחזיר את המגייס אחרי המחיקה ("קשר אחרון" מחושב מחדש). */
  delete(id: string): Observable<Recruiter> {
    return this.http.delete<Recruiter>(`${this.baseUrl}/${id}`);
  }
}
