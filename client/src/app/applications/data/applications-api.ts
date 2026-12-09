import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { NextActionUpdate } from '../../activities/models/activity';
import { ApplicationDetailsRequest } from '../models/application-details-request';
import { ApplicationStatus } from '../models/application-status';
import { CreateApplicationRequest } from '../models/create-application-request';
import { JobApplication } from '../models/job-application';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class ApplicationsApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/applications`;

  getAll(): Observable<JobApplication[]> {
    return this.http.get<JobApplication[]>(this.baseUrl);
  }

  getById(id: string): Observable<JobApplication> {
    return this.http.get<JobApplication>(`${this.baseUrl}/${id}`);
  }

  create(request: CreateApplicationRequest): Observable<JobApplication> {
    return this.http.post<JobApplication>(this.baseUrl, request);
  }

  update(id: string, request: ApplicationDetailsRequest): Observable<JobApplication> {
    return this.http.put<JobApplication>(`${this.baseUrl}/${id}`, request);
  }

  changeStatus(id: string, status: ApplicationStatus): Observable<JobApplication> {
    return this.http.patch<JobApplication>(`${this.baseUrl}/${id}/status`, { status });
  }

  /** מחליף רק את הפעולה הבאה ואת התאריך שלה. */
  setNextAction(id: string, update: NextActionUpdate): Observable<JobApplication> {
    return this.http.patch<JobApplication>(`${this.baseUrl}/${id}/next-action`, update);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
