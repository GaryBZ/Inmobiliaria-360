import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTableModule } from '@angular/material/table';
import { AuthService } from '../../core/services/auth.service';
import { ApiClientService } from '../../core/services/api-client.service';

type PortalRecord = Record<string, unknown>;

@Component({
  standalone: true,
  imports: [CurrencyPipe, DatePipe, RouterLink, MatButtonModule, MatCardModule, MatIconModule, MatProgressSpinnerModule, MatTableModule],
  templateUrl: './tenant-portal.component.html',
  styleUrl: './tenant-portal.component.css'
})
export class TenantPortalComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly api = inject(ApiClientService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  readonly user = this.auth.user;
  readonly contracts = signal<PortalRecord[]>([]);
  readonly payments = signal<PortalRecord[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');

  ngOnInit(): void {
    let completed = 0;
    const finish = (): void => {
      completed += 1;
      if (completed === 2) this.loading.set(false);
    };
    this.api.list<PortalRecord>('contratos', { page: 1, limit: 100 }).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(finish)
    ).subscribe({
      next: (items) => this.contracts.set(items),
      error: () => this.error.set('No se pudieron cargar tus contratos.')
    });
    this.api.list<PortalRecord>('pagos', { page: 1, limit: 100 }).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(finish)
    ).subscribe({
      next: (items) => this.payments.set(items),
      error: () => this.error.set('No se pudieron cargar tus pagos.')
    });
  }

  logout(): void {
    this.auth.logout();
    void this.router.navigate(['/login']);
  }

  value(record: PortalRecord, key: string): string {
    const raw = record[key];
    return raw === null || raw === undefined ? '—' : String(raw);
  }

  amount(record: PortalRecord, key: string): number {
    return Number(record[key] ?? 0);
  }
}
