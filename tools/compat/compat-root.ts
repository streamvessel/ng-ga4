import { Component, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { NgGa4Service, NgGa4TrackResult } from '@stream-vessel/ng-ga4';

// A signal, so the status renders in zoneless apps too.
@Component({
    selector: 'app-root',
    standalone: true,
    imports: [RouterOutlet],
    template: '<p id="status">{{ status() }}</p><router-outlet></router-outlet>',
})
export class CompatRoot {
    private readonly ga = inject(NgGa4Service);
    readonly status = signal('starting');

    constructor() {
        this.ga.setUserId('compat-user');
        this.ga.setUserProperties({ plan: 'compat' });
        const result: NgGa4TrackResult = this.ga.trackEvent('compat_check', { source: 'ci' });
        result.delivered.then((delivered) => this.status.set(`status=${result.status} delivered=${delivered}`));
        void this.ga.flush();
    }
}
