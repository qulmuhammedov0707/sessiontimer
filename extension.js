import St from 'gi://St';
import GLib from 'gi://GLib';
import Clutter from 'gi://Clutter';
import Shell from 'gi://Shell';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import { Extension } from 'resource:///org/gnome/shell/extensions/extension.js';

export default class PainTimerExtension extends Extension {
    constructor(metadata) {
        super(metadata);
        this._box = null;
        this._label = null;
        this._timeout = null;
        this._seconds = 0;
        this._tracker = Shell.WindowTracker.get_default();
    }

    enable() {
        this._box = new St.BoxLayout({
            style: 'background: rgba(0,0,0,0.8); color: #aaffaa; padding: 10px 16px; border-radius: 12px; border: 2px solid #5294e2; font-weight: bold;',
            reactive: true
        });

        this._label = new St.Label({ text: '00:00' });
        this._box.add_child(this._label);
        Main.uiGroup.add_child(this._box);
        this._box.set_position(50, 50);
        this._box.connect('button-press-event', () => {
            let [startX, startY, mask] = global.get_pointer();
            let [boxX, boxY] = this._box.get_transformed_position();
            let offsetX = startX - boxX;
            let offsetY = startY - boxY;

            const move = global.stage.connect('motion-event', () => {
                let [nx, ny, mask2] = global.get_pointer();
                this._box.set_position(nx - offsetX, ny - offsetY);
            });

            const up = global.stage.connect('button-release-event', () => {
                global.stage.disconnect(move);
                global.stage.disconnect(up);
            });

            return Clutter.EVENT_STOP;
        });

        this._timeout = GLib.timeout_add_seconds(GLib.PRIORITY_DEFAULT, 1, () => {
            const win = global.display.focus_window;
            let active = false;

            if (win) {
                const app = this._tracker.get_window_app(win);
                if (app) {
                    const id = app.get_id().toLowerCase();
                    if (id.includes('chrome') || id.includes('firefox') || id.includes('steam')) {
                        active = true;
                    }
                }
            }

            if (active) {
                this._seconds++;
                const m = String(Math.floor(this._seconds / 60)).padStart(2, '0');
                const s = String(this._seconds % 60).padStart(2, '0');
                this._label.text = `${m}:${s}`;
                this._box.show();
            } else {
                this._seconds = 0;
                this._box.hide();
            }

            return GLib.SOURCE_CONTINUE;
        });
    }

    disable() {
        if (this._timeout) {
            GLib.source_remove(this._timeout);
            this._timeout = null;
        }
        if (this._box) {
            this._box.destroy();
            this._box = null;
        }
        this._label = null;
        this._seconds = 0;
    }
}
