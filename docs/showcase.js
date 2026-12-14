/*
    Showcase behaviour for @degreesign/utils. Loaded with defer from index.html;
    keep every script rule in this file.
    The demo lazy-loads the real browser build and uses only its public API.
*/
/* Versionless so the page never repeats the package version. */
const CDN = `https://cdn.jsdelivr.net/npm/@degreesign/utils/dist/browser/degreesign.min.js`;

const card = document.getElementById(`demo-card`);
const thread = document.getElementById(`demo-thread`);
const empty = document.getElementById(`demo-empty`);
const statusEl = document.getElementById(`demo-status`);
const badge = document.getElementById(`demo-badge`);
const progress = document.getElementById(`demo-progress`);
const stepsEl = document.getElementById(`demo-steps`);
const stepsCount = document.getElementById(`demo-steps-count`);
const valuesEl = document.getElementById(`demo-values`);
const form = document.getElementById(`demo-form`);
const input = document.getElementById(`demo-input`);
const send = document.getElementById(`demo-send`);
const stop = document.getElementById(`demo-stop`);
const reset = document.getElementById(`demo-reset`);
const copy = document.getElementById(`copy-install`);

let bundlePromise = null;
let busy = false;
let runId = 0;
let lastInput = input.value;
let resultNode = null;

const setStatus = (text, kind = ``) => {
    statusEl.textContent = text;
    statusEl.dataset.kind = kind;
};

const setBusy = (value) => {
    busy = value;
    send.disabled = value;
    stop.hidden = !value;
    card.setAttribute(`aria-busy`, String(value));
};

const loadBundle = () => {
    if (window.dsUtils) return Promise.resolve(window.dsUtils);
    if (bundlePromise) return bundlePromise;
    bundlePromise = new Promise((resolve, reject) => {
        const script = document.createElement(`script`);
        script.src = CDN;
        script.async = true;
        script.onload = () => {
            if (window.dsUtils) resolve(window.dsUtils);
            else reject(new Error(`The bundle loaded without exposing dsUtils.`));
        };
        script.onerror = () => reject(new Error(`The bundle could not be downloaded.`));
        document.head.append(script);
    });
    return bundlePromise;
};

const parseSeries = (value) => {
    const parts = value.split(/[\s,]+/).filter(Boolean);
    const series = parts.map(Number);
    if (!series.length) throw new Error(`Enter at least one number.`);
    if (series.some((number) => !Number.isFinite(number))) {
        throw new Error(`Use numbers separated by commas or spaces.`);
    }
    return series;
};

const readSteps = () => {
    const value = Number.parseInt(stepsEl.value, 10);
    if (!Number.isFinite(value)) return 3;
    return Math.max(1, Math.min(5, value));
};

const addCell = (label, value, className = ``) => {
    const cell = document.createElement(`div`);
    const name = document.createElement(`span`);
    const result = document.createElement(`strong`);
    cell.className = className ? `result-cell ${className}` : `result-cell`;
    name.textContent = label;
    result.textContent = value;
    cell.append(name, result);
    return cell;
};

const renderResult = ({ series, total, mean, max, next, steps }) => {
    const box = document.createElement(`div`);
    const head = document.createElement(`div`);
    const title = document.createElement(`strong`);
    const meta = document.createElement(`span`);
    const grid = document.createElement(`div`);
    const note = document.createElement(`p`);

    box.className = `demo-result`;
    head.className = `result-head`;
    grid.className = `result-grid`;
    note.className = `result-note`;
    title.textContent = `Summary`;
    meta.textContent = `${series.length} values`;
    grid.append(
        addCell(`Sum`, total),
        addCell(`Mean`, mean),
        addCell(`Max`, max),
        addCell(`Next ${steps}`, next, `next`),
    );
    note.textContent = `Computed by @degreesign/utils in this page. Forecast values are capped at 3× the series max.`;
    head.append(title, meta);
    box.append(head, grid, note);
    return box;
};

const startRun = async ({ value, steps, id, onStage }) => {
    onStage(12, `Loading the browser bundle`);
    const utils = await loadBundle();
    if (id !== runId) return null;

    onStage(38, `Reading the series`);
    await utils.delayCode(180);
    if (id !== runId) return null;
    const series = parseSeries(value);

    onStage(68, `Summarising the series`);
    await utils.delayCode(180);
    if (id !== runId) return null;
    const total = utils.addCom(utils.rNum(utils.sumArr(series)));
    const mean = utils.rNum(utils.getMean(series));
    const max = utils.getMax(series);

    onStage(88, `Projecting the next values`);
    await utils.delayCode(180);
    if (id !== runId) return null;
    const next = utils.forecastNext({ currentPeriod: series, steps });

    onStage(100, `Finished`);
    return {
        series,
        total,
        mean,
        max,
        next: next.map((number) => number.toFixed(2)).join(` · `),
        steps,
    };
};

const submit = async (event) => {
    event.preventDefault();
    const value = input.value.trim();
    if (!value || busy) return;
    const id = ++runId;
    const steps = readSteps();
    lastInput = value;
    setBusy(true);
    input.value = ``;
    progress.hidden = false;
    progress.value = 0;
    badge.textContent = `loading`;
    valuesEl.textContent = `-`;
    stepsCount.textContent = String(steps);
    if (resultNode) resultNode.remove();
    resultNode = null;
    empty.hidden = true;
    setStatus(`Loading the package bundle...`);

    try {
        const result = await startRun({
            value,
            steps,
            id,
            onStage: (percent, message) => {
                if (id !== runId) return;
                progress.value = percent;
                setStatus(`${message} / ${percent}%`);
            },
        });
        if (id !== runId || !result) return;
        resultNode = renderResult(result);
        thread.append(resultNode);
        valuesEl.textContent = String(result.series.length);
        setBusy(false);
        badge.textContent = `finished`;
        progress.hidden = true;
        setStatus(`Finished. ${result.series.length} values summarised.`);
    } catch (error) {
        if (id !== runId) return;
        bundlePromise = null;
        setBusy(false);
        progress.hidden = true;
        badge.textContent = `error`;
        input.value = value;
        if (!thread.querySelector(`.demo-result`)) empty.hidden = false;
        setStatus(error?.message || `Could not run the demo.`, `error`);
    }
};

const stopRun = () => {
    runId += 1;
    setBusy(false);
    progress.hidden = true;
    progress.value = 0;
    if (!input.value.trim()) input.value = lastInput;
    if (!thread.querySelector(`.demo-result`)) empty.hidden = false;
    badge.textContent = `stopped`;
    setStatus(`Stopped.`);
};

const resetDemo = () => {
    runId += 1;
    setBusy(false);
    input.value = lastInput;
    resultNode = null;
    thread.replaceChildren(empty);
    empty.hidden = false;
    progress.hidden = true;
    progress.value = 0;
    valuesEl.textContent = `-`;
    stepsCount.textContent = `3`;
    badge.textContent = `nothing loaded`;
    setStatus(`Idle. Nothing loaded.`);
};

form.addEventListener(`submit`, submit);
stop.addEventListener(`click`, stopRun);
reset.addEventListener(`click`, resetDemo);
stepsEl.addEventListener(`input`, () => {
    if (!busy) stepsCount.textContent = String(readSteps());
});

copy.addEventListener(`click`, async () => {
    const command = copy.dataset.copy;
    let copied = false;
    try {
        await navigator.clipboard.writeText(command);
        copied = true;
    } catch {
        const area = document.createElement(`textarea`);
        area.value = command;
        area.setAttribute(`readonly`, ``);
        area.style.position = `fixed`;
        area.style.opacity = `0`;
        document.body.append(area);
        area.select();
        copied = document.execCommand(`copy`);
        area.remove();
    }
    copy.textContent = copied ? `Copied` : `Copy failed`;
    setTimeout(() => {
        copy.textContent = `Copy`;
    }, 1600);
});

/* Scroll spy and auto-centering for the floating menu. */
const menuLinks = [...document.querySelectorAll(`.float-button`)];
const menu = document.querySelector(`.floating-menu`);
const reduceMotion = window.matchMedia(`(prefers-reduced-motion: reduce)`).matches;
let activeLink = null;

const centerMenu = (link) => {
    if (!menu || !link) return;
    const menuRect = menu.getBoundingClientRect();
    const linkRect = link.getBoundingClientRect();
    menu.scrollTo({
        left: linkRect.left - menuRect.left + menu.scrollLeft -
            (menuRect.width - linkRect.width) / 2,
        behavior: reduceMotion ? `auto` : `smooth`,
    });
};

const setActive = (target) => {
    const link = menuLinks.find((item) => item.dataset.target === target);
    if (!link || link === activeLink) return;
    activeLink = link;
    for (const item of menuLinks) {
        const active = item === link;
        item.classList.toggle(`is-selected`, active);
        if (active) item.setAttribute(`aria-current`, `page`);
        else item.removeAttribute(`aria-current`);
    }
    centerMenu(link);
};

const sections = menuLinks
    .map((link) => document.querySelector(link.dataset.target))
    .filter((node) => node && node.id !== `top`);

const onScroll = () => {
    const mark = window.scrollY + window.innerHeight * 0.45;
    let active = `#top`;
    for (const section of sections) {
        if (section.offsetTop <= mark) active = `#${section.id}`;
    }
    setActive(active);
};

window.addEventListener(`scroll`, onScroll, { passive: true });
window.addEventListener(`resize`, () => centerMenu(activeLink));
for (const link of menuLinks) {
    link.addEventListener(`click`, () => setActive(link.dataset.target));
}
onScroll();

/* Reveal on scroll, with a no-observer fallback. */
const revealItems = document.querySelectorAll(`.reveal`);
if (`IntersectionObserver` in window) {
    const observer = new IntersectionObserver((entries) => {
        for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            entry.target.classList.add(`in`);
            observer.unobserve(entry.target);
        }
    }, { rootMargin: `0px 0px -8% 0px`, threshold: 0.08 });
    for (const item of revealItems) observer.observe(item);
} else {
    for (const item of revealItems) item.classList.add(`in`);
}
