import { system } from "@minecraft/server";
import { ModalFormData } from "@minecraft/server-ui";
import { Timeline } from "./Timeline";
import { TimelineSettingsForm } from "./TimelineSettingsForm";
import { TimelineWelcomeForm } from "./TimelineWelcomeForm";
import { forceShow } from "../../../../include/utils";
import Understudies from "../Understudies";

export class TimelineForm {
    static FORM_MARKER = '§t§i§m§e§l§i§n§e§r';
    static ROW_MARKER = '§r§o§w§r';
    static CELL_MARKER = '§c§e§l§r';
    static PAGE_MARKER = '§p§a§g§r';
    static TRACK_PAGE_MARKER = '§t§p§g§r';
    static DISABLED_CELL_MARKER = '§d§i§s§r';
    static SETTINGS_MARKER = '§s§e§t§r';
    static HEADER_MARKER = '§h§e§d§r';

    static ROW_STRIDE = Timeline.PAGE_WIDTH + 1;
    static TRAILING_CONTROL_COUNT = 5;
    static ROWS_PER_PAGE = 13;
    static HEADER_INTERVAL = 5;
    static MAX_PAGES = Timeline.MAX_LOOP_LENGTH / Timeline.PAGE_WIDTH;
    static BLOCK_SIZE = (TimelineForm.ROWS_PER_PAGE + 1) * TimelineForm.ROW_STRIDE;
    static CLIENT_PAGE_LIMIT = 2;

    #player;
    #understudy;
    #page;
    #trackPage;
    #rows = [];
    #blockPages = [];

    constructor(player, understudy, page = 0, trackPage = 0) {
        this.#player = player;
        this.#understudy = understudy;
        this.#page = page;
        this.#trackPage = trackPage;
    }

    static pageCount(timeline) {
        return Math.min(timeline.pageCount, TimelineForm.MAX_PAGES);
    }

    static trackPageCount(timeline) {
        return Math.max(1, Math.ceil(timeline.tracks.length / TimelineForm.ROWS_PER_PAGE));
    }

    static pageOptionMarker(page) {
        const digits = String(page + 1).split('').map(digit => `§${digit}`).join('');
        return `§q${digits}§q`;
    }

    static #usesClientPages(pageCount) {
        return pageCount > 1 && pageCount <= TimelineForm.CLIENT_PAGE_LIMIT;
    }

    static trackPageOf(timeline, track) {
        return Math.max(0, Math.floor(timeline.tracks.indexOf(track) / TimelineForm.ROWS_PER_PAGE));
    }

    get page() {
        return this.#page;
    }

    get trackPage() {
        return this.#trackPage;
    }

    get #timeline() {
        return this.#understudy.actions.timeline;
    }

    build() {
        const timeline = this.#timeline;
        const trackPageCount = TimelineForm.trackPageCount(timeline);
        this.#trackPage = Math.min(this.#trackPage, trackPageCount - 1);
        const pageCount = TimelineForm.pageCount(timeline);
        this.#page = Math.min(this.#page, pageCount - 1);
        const form = new ModalFormData().title({ rawtext: [
            { text: TimelineForm.FORM_MARKER },
            { translate: 'simplayer.timeline.title', with: [this.#understudy.name] }
        ] });
        const firstRow = this.#trackPage * TimelineForm.ROWS_PER_PAGE;
        this.#rows = timeline.tracks.slice(firstRow, firstRow + TimelineForm.ROWS_PER_PAGE);
        this.#blockPages = TimelineForm.#usesClientPages(pageCount) ? Array.from({ length: pageCount }, (_, page) => page) : [this.#page];
        for (const page of this.#blockPages)
            this.#addBlock(form, timeline, page);
        form.slider({ translate: 'simplayer.timeline.looplength' }, Timeline.MIN_LOOP_LENGTH, Timeline.MAX_LOOP_LENGTH, { valueStep: 1, defaultValue: timeline.loopLength });
        if (this.#blockPages.length > 1)
            this.#addPageDropdown(form, pageCount);
        else
            this.#addPageSlider(form, TimelineForm.PAGE_MARKER, 'simplayer.timeline.page', this.#page, pageCount);
        this.#addPageSlider(form, TimelineForm.TRACK_PAGE_MARKER, 'simplayer.timeline.trackpage', this.#trackPage, trackPageCount);
        form.toggle({ rawtext: [{ text: TimelineForm.SETTINGS_MARKER }, { translate: 'simplayer.timeline.settings.open' }] }, { defaultValue: false });
        form.label({ rawtext: this.#pageLabel(pageCount, trackPageCount) });
        form.submitButton({ translate: 'simplayer.timeline.save' });
        return form;
    }

    apply(formValues) {
        const timeline = this.#timeline;
        const clientPages = this.#blockPages.length > 1;
        const trailingStart = clientPages ? this.#blockPages.length * TimelineForm.BLOCK_SIZE : (this.#rows.length + 1) * TimelineForm.ROW_STRIDE;
        const selectedPage = clientPages
            ? this.#selectedIndex(formValues[trailingStart + 1], this.#page, this.#blockPages.length)
            : this.#selectedPage(formValues[trailingStart + 1], this.#page, TimelineForm.pageCount(timeline));
        const selectedTrackPage = this.#selectedPage(formValues[trailingStart + 2], this.#trackPage, TimelineForm.trackPageCount(timeline));
        const lengthChanged = this.#applyLoopLength(timeline, formValues[trailingStart]);
        this.#blockPages.forEach((page, block) => {
            const blockStart = clientPages ? block * TimelineForm.BLOCK_SIZE : 0;
            this.#rows.forEach((track, row) => this.#applyRow(timeline, track, page, blockStart + (row + 1) * TimelineForm.ROW_STRIDE + 1, formValues));
        });
        const openSettings = formValues[trailingStart + 3] === true;
        if (clientPages)
            this.#page = selectedPage;
        if (!lengthChanged && selectedPage === this.#page && selectedTrackPage === this.#trackPage)
            return { nextPage: void 0, nextTrackPage: void 0, openSettings };
        return {
            nextPage: Math.min(selectedPage, TimelineForm.pageCount(timeline) - 1),
            nextTrackPage: Math.min(selectedTrackPage, TimelineForm.trackPageCount(timeline) - 1),
            openSettings
        };
    }

    async show() {
        if (this.#timeline.tracks.length === 0) {
            new TimelineWelcomeForm(this.#player, this.#understudy).show();
            return;
        }
        try {
            const response = await forceShow(this.#player, this.build());
            if (response.canceled)
                return;
            if (!this.#understudy.isConnected()) {
                this.#player.sendMessage(Understudies.getNotOnlineMessage(this.#understudy.name));
                return;
            }
            const { nextPage, nextTrackPage, openSettings } = this.apply(response.formValues);
            const page = nextPage ?? this.#page;
            const trackPage = nextTrackPage ?? this.#trackPage;
            if (openSettings)
                system.run(() => new TimelineSettingsForm(this.#player, this.#understudy, page, trackPage).show());
            else if (nextPage !== void 0)
                system.run(() => new TimelineForm(this.#player, this.#understudy, page, trackPage).show());
        } catch (error) {
            this.#player.sendMessage(`§cError: ${error.message}`);
        }
    }

    #addPageSlider(form, marker, labelKey, page, pageCount) {
        if (pageCount > 1)
            form.slider({ rawtext: [{ text: marker }, { translate: labelKey }] }, 1, pageCount, { valueStep: 1, defaultValue: page + 1 });
        else
            form.label({ text: '' });
    }

    #addPageDropdown(form, pageCount) {
        const options = this.#blockPages.map(page => ({ rawtext: [
            { text: TimelineForm.pageOptionMarker(page) },
            { translate: 'simplayer.timeline.page.current', with: [String(page + 1), String(pageCount)] }
        ] }));
        form.dropdown({ rawtext: [{ text: TimelineForm.PAGE_MARKER }, { translate: 'simplayer.timeline.page' }] }, options, { defaultValueIndex: this.#page });
    }

    #pageLabel(pageCount, trackPageCount) {
        const rawtext = [{ text: TimelineForm.PAGE_MARKER }];
        if (this.#blockPages.length === 1)
            rawtext.push({ translate: 'simplayer.timeline.page.current', with: [String(this.#page + 1), String(pageCount)] });
        if (trackPageCount > 1) {
            if (this.#blockPages.length === 1)
                rawtext.push({ text: '   ' });
            rawtext.push({ translate: 'simplayer.timeline.trackpage.current', with: [String(this.#trackPage + 1), String(trackPageCount)] });
        }
        return rawtext;
    }

    #addBlock(form, timeline, page) {
        this.#addHeader(form, page, this.#longestLoop(timeline));
        for (const track of this.#rows)
            this.#addRow(form, track, page, timeline.loopLength);
        if (this.#blockPages.length === 1)
            return;
        for (let element = (this.#rows.length + 1) * TimelineForm.ROW_STRIDE; element < TimelineForm.BLOCK_SIZE; element++)
            form.label('');
    }

    #addHeader(form, page, longestLoop) {
        form.label(TimelineForm.HEADER_MARKER);
        for (let column = 0; column < Timeline.PAGE_WIDTH; column++) {
            const tick = TimelineForm.#offsetAt(page, column) + 1;
            const numbered = tick % TimelineForm.HEADER_INTERVAL === 0 && tick <= longestLoop;
            form.label(numbered ? `${TimelineForm.HEADER_MARKER}${tick}` : TimelineForm.HEADER_MARKER);
        }
    }

    #longestLoop(timeline) {
        return Math.max(timeline.loopLength, ...timeline.tracks.map(track => track.effectiveLength(timeline.loopLength)));
    }

    #addRow(form, track, page, loopLength) {
        form.label({ rawtext: [{ text: TimelineForm.ROW_MARKER }, ...track.labelParts()] });
        const length = track.effectiveLength(loopLength);
        for (let column = 0; column < Timeline.PAGE_WIDTH; column++) {
            const offset = TimelineForm.#offsetAt(page, column);
            if (offset < length)
                form.toggle(`${TimelineForm.CELL_MARKER}${offset + 1}`, { defaultValue: track.isActive(offset) });
            else
                form.toggle(`${TimelineForm.CELL_MARKER}${TimelineForm.DISABLED_CELL_MARKER}`, { defaultValue: false });
        }
    }

    #applyRow(timeline, track, page, cellStart, formValues) {
        if (timeline.getTrack(track.key) !== track)
            return;
        for (let column = 0; column < Timeline.PAGE_WIDTH; column++)
            track.setActive(TimelineForm.#offsetAt(page, column), formValues[cellStart + column] === true, timeline.loopLength);
    }

    #applyLoopLength(timeline, loopLength) {
        if (loopLength === timeline.loopLength)
            return false;
        return timeline.setLoopLength(loopLength);
    }

    static #offsetAt(page, column) {
        return page * Timeline.PAGE_WIDTH + column;
    }

    #selectedPage(pageNumber, currentPage, pageCount) {
        if (!Number.isInteger(pageNumber))
            return currentPage;
        return this.#selectedIndex(pageNumber - 1, currentPage, pageCount);
    }

    #selectedIndex(index, currentIndex, count) {
        if (!Number.isInteger(index) || index < 0 || index >= count)
            return currentIndex;
        return index;
    }
}
