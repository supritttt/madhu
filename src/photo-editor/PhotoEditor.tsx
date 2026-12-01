import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, DragEvent } from 'react';
import { applyY2kFilter, applyY2kFilterInChunks } from './photoFilterFunctions';
import { y2kFilters } from './photoFilterConfig';
import type { Y2kFilterCategory, Y2kFilterId } from './photoFilterConfig';

const MAX_PREVIEW_EDGE = 960;
const DEFAULT_FILTER: Y2kFilterId = 'digital-camera-2004';
const DEFAULT_INTENSITY = 76;
const ACCEPTED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const FAVORITES_STORAGE_KEY = 'madhu-photo-editor-favorites-v1';
const RECENT_STORAGE_KEY = 'madhu-photo-editor-recents-v1';
const FILTER_PREVIEW_IMAGE_SRC = '/filter-preview-sample.jpg';
const MAX_EDIT_HISTORY = 50;
const FILTER_CATEGORIES: Array<'All' | 'Favorites' | 'Recent' | Y2kFilterCategory> = [
  'All', 'Y2K', 'Film', 'Vintage', 'Dreamy', 'Digital', 'Favorites', 'Recent',
];
type FilterCategory = (typeof FILTER_CATEGORIES)[number];

function FilterCategoryIcon({ category }: { category: FilterCategory }) {
  return (
    <svg
      className="photo-editor-category-icon"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {category === 'All' && (
        <g>
          <path d="M3 7h3l1.4-2h5.2L14 7h3v9H3z" />
          <circle cx="10" cy="11.5" r="2.8" />
          <path d="M14.5 9.2h1" />
        </g>
      )}
      {category === 'Favorites' && (
        <path d="M10 16.8 3.8 10.7C.6 6.8 6.1 2.9 10 7c3.9-4.1 9.4-.2 6.2 3.7L10 16.8Z" />
      )}
      {category === 'Recent' && (
        <g>
          <circle cx="10" cy="10" r="7" />
          <path d="M10 5.8v4.5l3 1.8" />
        </g>
      )}
      {category === 'Y2K' && (
        <path d="M10 2.5 11.8 8l5.7 2-5.7 1.8L10 17.5 8.2 11.8 2.5 10l5.7-2L10 2.5Z" />
      )}
      {category === 'Film' && (
        <g>
          <rect x="4" y="2.8" width="12" height="14.4" rx="1.4" />
          <path d="M7.5 3v14M12.5 3v14M4 6h3.5M12.5 6H16M4 14h3.5M12.5 14H16" />
        </g>
      )}
      {category === 'Vintage' && (
        <g>
          <circle cx="10" cy="10" r="3.2" />
          <path d="M10 1.8v2M10 16.2v2M1.8 10h2M16.2 10h2M4.2 4.2l1.4 1.4M14.4 14.4l1.4 1.4M15.8 4.2l-1.4 1.4M5.6 14.4l-1.4 1.4" />
        </g>
      )}
      {category === 'Dreamy' && (
        <g>
          <path d="M13.7 3.2a6.8 6.8 0 1 0 3.1 11.9A7 7 0 0 1 13.7 3.2Z" />
          <path d="m5 3 .6 1.6L7.2 5l-1.6.6L5 7.2l-.6-1.6L2.8 5l1.6-.4L5 3Z" />
        </g>
      )}
      {category === 'Digital' && (
        <g fill="currentColor" stroke="none">
          <path d="M3 3h4v4H3zM8 3h4v4H8zM13 3h4v4h-4zM3 8h4v4H3zM8 8h4v4H8zM13 8h4v4h-4zM3 13h4v4H3zM8 13h4v4H8zM13 13h4v4h-4z" />
        </g>
      )}
    </svg>
  );
}

type PhotoEditorMenu = 'File' | 'Edit' | 'View' | 'Image' | 'Options' | 'Help';
type PhotoEditorCommand =
  | 'open-photo' | 'save-png' | 'save-jpg' | 'undo' | 'redo' | 'reset-edits' | 'show-original'
  | 'show-before' | 'show-after' | 'compare' | 'zoom-in' | 'zoom-out' | 'zoom-fit'
  | 'browse-filters' | 'focus-intensity' | 'favorite-filter' | 'new-grain' | 'show-help';
interface PhotoEditSnapshot {
  filterId: Y2kFilterId;
  intensity: number;
}
interface PhotoEditHistory {
  entries: PhotoEditSnapshot[];
  index: number;
}
interface StoredFilterPreferences {
  favorites: Y2kFilterId[];
  recent: Y2kFilterId[];
  warning: string;
}
const photoEditorMenus: Record<PhotoEditorMenu, Array<{ label: string; command: PhotoEditorCommand }>> = {
  File: [
    { label: 'Open a photo…', command: 'open-photo' },
    { label: 'Save full-resolution PNG…', command: 'save-png' },
    { label: 'Save full-resolution JPG…', command: 'save-jpg' },
  ],
  Edit: [
    { label: 'Undo', command: 'undo' },
    { label: 'Redo', command: 'redo' },
    { label: 'Reset edits', command: 'reset-edits' },
    { label: 'Restore original photo', command: 'show-original' },
  ],
  View: [
    { label: 'Show before', command: 'show-before' },
    { label: 'Show after', command: 'show-after' },
    { label: 'Show comparison', command: 'compare' },
  ],
  Image: [
    { label: 'Zoom in', command: 'zoom-in' },
    { label: 'Zoom out', command: 'zoom-out' },
    { label: 'Fit to window', command: 'zoom-fit' },
  ],
  Options: [
    { label: 'Focus filter intensity', command: 'focus-intensity' },
    { label: 'Favorite current filter', command: 'favorite-filter' },
    { label: 'Reseed film grain', command: 'new-grain' },
  ],
  Help: [
    { label: 'How to use this editor', command: 'show-help' },
  ],
};
const paintTools: Array<{ glyph: string; label: string; command: PhotoEditorCommand }> = [
  { glyph: '◐', label: 'Compare before and after', command: 'compare' },
  { glyph: '＋', label: 'Zoom in on the preview', command: 'zoom-in' },
  { glyph: '−', label: 'Zoom out on the preview', command: 'zoom-out' },
  { glyph: '↶', label: 'Show the original photo', command: 'show-original' },
  { glyph: '↺', label: 'Reset edits', command: 'reset-edits' },
  { glyph: '✧', label: 'Browse the filter presets', command: 'browse-filters' },
  { glyph: '♥', label: 'Favorite the current filter', command: 'favorite-filter' },
  { glyph: '⌕', label: 'Focus filter intensity', command: 'focus-intensity' },
  { glyph: '▧', label: 'Show before and after', command: 'show-before' },
  { glyph: '▣', label: 'Show the edited photo', command: 'show-after' },
  { glyph: '▤', label: 'Fit preview to window', command: 'zoom-fit' },
];
const paintPalette = [
  '#000000', '#ffffff', '#7f7f7f', '#c3c3c3', '#880015', '#ed1c24',
  '#ff7f27', '#fff200', '#22b14c', '#00a2e8', '#3f48cc', '#a349a4',
  '#7f3300', '#ffadc9', '#ffc90e', '#efe4b0', '#b5e61d', '#99d9ea',
  '#7092be', '#c8bfe7', '#663931', '#d9a066', '#00a8a8', '#f29ac2',
];

const EMPTY_FILTER_PREFERENCES: StoredFilterPreferences = {
  favorites: [],
  recent: [],
  warning: '',
};

function isY2kFilterId(value: unknown): value is Y2kFilterId {
  return typeof value === 'string' && y2kFilters.some((filter) => filter.id === value);
}

function readStoredFilterIds(key: string, maximum: number): Y2kFilterId[] {
  const storedValue = window.localStorage.getItem(key);
  if (!storedValue) return [];

  const parsedValue: unknown = JSON.parse(storedValue);
  if (!Array.isArray(parsedValue)) throw new Error('Stored filter preferences are invalid.');

  return [...new Set(parsedValue.filter(isY2kFilterId))].slice(0, maximum);
}

function loadStoredFilterPreferences(): StoredFilterPreferences {
  if (typeof window === 'undefined') return EMPTY_FILTER_PREFERENCES;
  try {
    return {
      favorites: readStoredFilterIds(FAVORITES_STORAGE_KEY, y2kFilters.length),
      recent: readStoredFilterIds(RECENT_STORAGE_KEY, 8),
      warning: '',
    };
  } catch {
    return {
      ...EMPTY_FILTER_PREFERENCES,
      warning: 'Saved favorites or recent filters could not be loaded from this browser.',
    };
  }
}

function isSupportedPhoto(file: File): boolean {
  return ACCEPTED_TYPES.has(file.type) || /\.(jpe?g|png|webp)$/i.test(file.name);
}

interface PreviewBuffers {
  original: ImageData;
  filtered: ImageData;
  width: number;
  height: number;
}

interface FilterThumbnailProps {
  sourceImage: HTMLImageElement | null;
  filterId: Y2kFilterId;
  intensity: number;
  seed: number;
  selected: boolean;
  favorite: boolean;
  onSelect: () => void;
  onToggleFavorite: () => void;
}

function getPreviewDimensions(image: HTMLImageElement): { width: number; height: number } {
  const scale = Math.min(1, MAX_PREVIEW_EDGE / image.naturalWidth, MAX_PREVIEW_EDGE / image.naturalHeight);
  return {
    width: Math.max(1, Math.round(image.naturalWidth * scale)),
    height: Math.max(1, Math.round(image.naturalHeight * scale)),
  };
}

function drawImageCover(
  context: CanvasRenderingContext2D,
  image: HTMLImageElement,
  width: number,
  height: number,
): void {
  const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
  const sourceWidth = width / scale;
  const sourceHeight = height / scale;
  const sourceX = (image.naturalWidth - sourceWidth) / 2;
  const sourceY = (image.naturalHeight - sourceHeight) / 2;
  context.drawImage(image, sourceX, sourceY, sourceWidth, sourceHeight, 0, 0, width, height);
}

function copyImageData(imageData: ImageData): ImageData {
  return new ImageData(new Uint8ClampedArray(imageData.data), imageData.width, imageData.height);
}

function FilterThumbnail({
  sourceImage,
  filterId,
  intensity,
  seed,
  selected,
  favorite,
  onSelect,
  onToggleFavorite,
}: FilterThumbnailProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const filter = y2kFilters.find((item) => item.id === filterId);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d', { willReadFrequently: true });
    if (!canvas || !context || !filter) return;

    canvas.width = 120;
    canvas.height = 76;
    if (sourceImage) {
      drawImageCover(context, sourceImage, canvas.width, canvas.height);
      const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
      applyY2kFilter(pixels, filter.id, intensity, seed);
      context.putImageData(pixels, 0, 0);
      return;
    }

    const placeholder = context.createLinearGradient(0, 0, canvas.width, canvas.height);
    placeholder.addColorStop(0, filter.thumbnailColors[0]);
    placeholder.addColorStop(1, filter.thumbnailColors[1]);
    context.fillStyle = placeholder;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = '#ffffff52';
    context.beginPath();
    context.arc(87, 21, 17, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#281d34b3';
    context.font = 'bold 8px monospace';
    context.fillText('Y2K', 8, 63);
  }, [filter, intensity, seed, sourceImage]);

  if (!filter) return null;

  return (
    <div className="photo-editor-filter-card">
      <button
        className={`photo-editor-filter${selected ? ' is-selected' : ''}`}
        type="button"
        aria-pressed={selected}
        onClick={onSelect}
      >
        <canvas ref={canvasRef} aria-hidden="true" />
        <span className="photo-editor-filter-name">
          <span className={`photo-editor-filter-icon photo-editor-filter-icon--${filter.category.toLowerCase()}`}>
            <FilterCategoryIcon category={filter.category} />
          </span>
          {filter.name}
        </span>
        <small>{filter.category}</small>
      </button>
      <button
        className={`photo-editor-filter-favorite${favorite ? ' is-favorite' : ''}`}
        type="button"
        aria-label={`${favorite ? 'Remove' : 'Add'} ${filter.name} ${favorite ? 'from' : 'to'} favorites`}
        aria-pressed={favorite}
        onClick={onToggleFavorite}
      >
        {favorite ? '♥' : '♡'}
      </button>
    </div>
  );
}

export default function PhotoEditor() {
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);
  const previewBuffersRef = useRef<PreviewBuffers | null>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const intensityInputRef = useRef<HTMLInputElement>(null);
  const [storedPreferences] = useState(loadStoredFilterPreferences);
  const [editHistory, setEditHistory] = useState<PhotoEditHistory>(() => ({
    entries: [{ filterId: DEFAULT_FILTER, intensity: DEFAULT_INTENSITY }],
    index: 0,
  }));
  const editHistoryRef = useRef(editHistory);
  const currentEditRef = useRef<PhotoEditSnapshot>({ filterId: DEFAULT_FILTER, intensity: DEFAULT_INTENSITY });
  const intensityGestureRef = useRef(false);
  const dragDepthRef = useRef(0);
  const [originalFile, setOriginalFile] = useState<File | null>(null);
  const [sourceUrl, setSourceUrl] = useState('');
  const [sourceImage, setSourceImage] = useState<HTMLImageElement | null>(null);
  const [filterPreviewImage, setFilterPreviewImage] = useState<HTMLImageElement | null>(null);
  const [filterPreviewError, setFilterPreviewError] = useState('');
  const [filterId, setFilterId] = useState<Y2kFilterId>(DEFAULT_FILTER);
  const [intensity, setIntensity] = useState(DEFAULT_INTENSITY);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<(typeof FILTER_CATEGORIES)[number]>('All');
  const [favoriteFilterIds, setFavoriteFilterIds] = useState<Y2kFilterId[]>(storedPreferences.favorites);
  const [recentFilterIds, setRecentFilterIds] = useState<Y2kFilterId[]>(storedPreferences.recent);
  const [storageWarning, setStorageWarning] = useState(storedPreferences.warning);
  const [openMenu, setOpenMenu] = useState<PhotoEditorMenu | null>(null);
  const [activePaintTool, setActivePaintTool] = useState(0);
  const [previewZoom, setPreviewZoom] = useState(1);
  const [paintWindowOpen, setPaintWindowOpen] = useState(true);
  const [paintWindowMinimized, setPaintWindowMinimized] = useState(false);
  const [paintWindowMaximized, setPaintWindowMaximized] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [comparisonPosition, setComparisonPosition] = useState(50);
  const [seed, setSeed] = useState(1);
  const [previewVersion, setPreviewVersion] = useState(0);
  const [previewBusy, setPreviewBusy] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportedUrl, setExportedUrl] = useState('');
  const [exportedExtension, setExportedExtension] = useState<'png' | 'jpg'>('png');
  const [error, setError] = useState('');
  const activeFilter = y2kFilters.find((filter) => filter.id === filterId) || y2kFilters[0];
  const canUndo = editHistory.index > 0;
  const canRedo = editHistory.index < editHistory.entries.length - 1;
  const recentFilters = recentFilterIds.flatMap((id) => {
    const filter = y2kFilters.find((item) => item.id === id);
    return filter ? [filter] : [];
  });
  const searchNeedle = searchTerm.trim().toLocaleLowerCase();
  const availableFilters = selectedCategory === 'Recent'
    ? recentFilters
    : y2kFilters.filter((filter) => {
      if (selectedCategory === 'Favorites') return favoriteFilterIds.includes(filter.id);
      if (selectedCategory !== 'All' && filter.category !== selectedCategory) return false;
      return true;
    });
  const visibleFilters = availableFilters.filter((filter) => (
    !searchNeedle
    || filter.name.toLocaleLowerCase().includes(searchNeedle)
    || filter.category.toLocaleLowerCase().includes(searchNeedle)
  ));

  useEffect(() => {
    const image = new Image();
    image.onload = () => setFilterPreviewImage(image);
    image.onerror = () => setFilterPreviewError('Filter sample images could not be loaded.');
    image.src = FILTER_PREVIEW_IMAGE_SRC;
    return () => {
      image.onload = null;
      image.onerror = null;
    };
  }, []);

  useEffect(() => {
    if (!sourceUrl) {
      setSourceImage(null);
      return undefined;
    }

    let cancelled = false;
    const image = new Image();
    image.onload = () => {
      if (cancelled) return;
      setSourceImage(image);
      setError('');
    };
    image.onerror = () => {
      if (!cancelled) {
        setSourceImage(null);
        setError('This image could not be opened. Try a JPG, PNG, or WebP file.');
      }
    };
    image.src = sourceUrl;

    return () => {
      cancelled = true;
      image.onload = null;
      image.onerror = null;
      URL.revokeObjectURL(sourceUrl);
    };
  }, [sourceUrl]);

  useEffect(() => {
    if (!exportedUrl) return undefined;
    return () => URL.revokeObjectURL(exportedUrl);
  }, [exportedUrl]);

  useEffect(() => {
    try {
      window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favoriteFilterIds));
      window.localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(recentFilterIds));
      setStorageWarning('');
    } catch {
      setStorageWarning('Favorites and recent filters could not be saved in this browser.');
    }
  }, [favoriteFilterIds, recentFilterIds]);

  useEffect(() => {
    setExportedUrl('');
  }, [filterId, intensity, seed, sourceUrl]);

  useEffect(() => {
    if (!sourceImage) {
      previewBuffersRef.current = null;
      setPreviewBusy(false);
      return undefined;
    }

    setPreviewBusy(true);
    const timer = window.setTimeout(() => {
      try {
        const dimensions = getPreviewDimensions(sourceImage);
        const workingCanvas = document.createElement('canvas');
        workingCanvas.width = dimensions.width;
        workingCanvas.height = dimensions.height;
        const context = workingCanvas.getContext('2d', { willReadFrequently: true });
        if (!context) throw new Error('Your browser could not prepare the filter preview.');

        context.drawImage(sourceImage, 0, 0, dimensions.width, dimensions.height);
        const original = context.getImageData(0, 0, dimensions.width, dimensions.height);
        const filtered = copyImageData(original);
        applyY2kFilter(filtered, filterId, intensity, seed);
        previewBuffersRef.current = {
          original,
          filtered,
          width: dimensions.width,
          height: dimensions.height,
        };
        setPreviewVersion((version) => version + 1);
        setPreviewBusy(false);
        setError('');
      } catch (previewError) {
        setPreviewBusy(false);
        setError(previewError instanceof Error
          ? previewError.message
          : 'The filter preview could not be created.');
      }
    }, 60);

    return () => window.clearTimeout(timer);
  }, [filterId, intensity, seed, sourceImage]);

  useEffect(() => {
    const buffers = previewBuffersRef.current;
    const canvas = previewCanvasRef.current;
    if (!buffers || !canvas) return;

    canvas.width = buffers.width;
    canvas.height = buffers.height;
    const context = canvas.getContext('2d');
    if (!context) {
      setError('Your browser could not display the photo preview.');
      return;
    }

    const splitX = Math.round(buffers.width * comparisonPosition / 100);
    const composite = new Uint8ClampedArray(buffers.filtered.data);
    for (let y = 0; y < buffers.height; y += 1) {
      const row = y * buffers.width * 4;
      for (let x = 0; x < splitX; x += 1) {
        const pixel = row + x * 4;
        composite[pixel] = buffers.original.data[pixel];
        composite[pixel + 1] = buffers.original.data[pixel + 1];
        composite[pixel + 2] = buffers.original.data[pixel + 2];
        composite[pixel + 3] = buffers.original.data[pixel + 3];
      }
    }

    context.putImageData(new ImageData(composite, buffers.width, buffers.height), 0, 0);
    const dividerX = Math.min(buffers.width - 1, splitX);
    context.beginPath();
    context.moveTo(dividerX, 0);
    context.lineTo(dividerX, buffers.height);
    context.lineWidth = Math.max(2, buffers.width / 400);
    context.strokeStyle = '#fff';
    context.shadowColor = '#281d34a6';
    context.shadowBlur = 7;
    context.stroke();
    context.shadowBlur = 0;
    context.beginPath();
    context.arc(dividerX, buffers.height / 2, Math.max(12, buffers.width / 35), 0, Math.PI * 2);
    context.fillStyle = '#fff';
    context.fill();
    context.strokeStyle = '#d95c9d';
    context.lineWidth = Math.max(2, buffers.width / 480);
    context.stroke();
    context.fillStyle = '#9b5b95';
    context.font = `bold ${Math.max(11, buffers.width / 55)}px monospace`;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText('↔', dividerX, buffers.height / 2);
  }, [comparisonPosition, previewVersion]);

  const applyEditSnapshot = (snapshot: PhotoEditSnapshot): void => {
    currentEditRef.current = snapshot;
    setFilterId(snapshot.filterId);
    setIntensity(snapshot.intensity);
  };

  const recordEditSnapshot = (snapshot: PhotoEditSnapshot): void => {
    const currentHistory = editHistoryRef.current;
    const currentSnapshot = currentHistory.entries[currentHistory.index];
    if (currentSnapshot.filterId === snapshot.filterId && currentSnapshot.intensity === snapshot.intensity) return;

    const entries = [
      ...currentHistory.entries.slice(0, currentHistory.index + 1),
      snapshot,
    ].slice(-MAX_EDIT_HISTORY);
    const nextHistory = { entries, index: entries.length - 1 };
    editHistoryRef.current = nextHistory;
    setEditHistory(nextHistory);
  };

  const updateEditSnapshot = (snapshot: PhotoEditSnapshot): void => {
    applyEditSnapshot(snapshot);
    recordEditSnapshot(snapshot);
  };

  const finishIntensityEdit = (): void => {
    if (!intensityGestureRef.current) return;
    intensityGestureRef.current = false;
    recordEditSnapshot(currentEditRef.current);
  };

  const handleIntensityChange = (nextIntensity: number): void => {
    intensityGestureRef.current = true;
    applyEditSnapshot({ ...currentEditRef.current, intensity: nextIntensity });
  };

  const undoEdit = (): void => {
    finishIntensityEdit();
    const currentHistory = editHistoryRef.current;
    if (currentHistory.index === 0) return;
    const nextHistory = { ...currentHistory, index: currentHistory.index - 1 };
    editHistoryRef.current = nextHistory;
    setEditHistory(nextHistory);
    applyEditSnapshot(nextHistory.entries[nextHistory.index]);
  };

  const redoEdit = (): void => {
    finishIntensityEdit();
    const currentHistory = editHistoryRef.current;
    if (currentHistory.index >= currentHistory.entries.length - 1) return;
    const nextHistory = { ...currentHistory, index: currentHistory.index + 1 };
    editHistoryRef.current = nextHistory;
    setEditHistory(nextHistory);
    applyEditSnapshot(nextHistory.entries[nextHistory.index]);
  };

  const loadPhotoFile = (file: File): void => {
    if (!isSupportedPhoto(file)) {
      setError('Choose a JPG, PNG, or WebP image to edit.');
      return;
    }

    finishIntensityEdit();
    try {
      const nextSourceUrl = URL.createObjectURL(file);
      const initialSnapshot = { filterId: DEFAULT_FILTER, intensity: DEFAULT_INTENSITY };
      const initialHistory = { entries: [initialSnapshot], index: 0 };
      currentEditRef.current = initialSnapshot;
      editHistoryRef.current = initialHistory;
      intensityGestureRef.current = false;
      setEditHistory(initialHistory);
      previewBuffersRef.current = null;
      setOriginalFile(file);
      setSourceImage(null);
      setSourceUrl(nextSourceUrl);
      setFilterId(DEFAULT_FILTER);
      setIntensity(DEFAULT_INTENSITY);
      setComparisonPosition(50);
      setPreviewZoom(1);
      setSeed(Math.floor(Math.random() * 0xffffffff));
      setPreviewVersion(0);
      setError('');
    } catch {
      setError('The selected photo could not be loaded from this device.');
    }
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>): void => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (file) loadPhotoFile(file);
  };

  const handlePhotoDragEnter = (event: DragEvent<HTMLDivElement>): void => {
    if (!Array.from(event.dataTransfer.types).includes('Files')) return;
    event.preventDefault();
    dragDepthRef.current += 1;
    setIsDragOver(true);
  };

  const handlePhotoDragOver = (event: DragEvent<HTMLDivElement>): void => {
    if (!Array.from(event.dataTransfer.types).includes('Files')) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
  };

  const handlePhotoDragLeave = (event: DragEvent<HTMLDivElement>): void => {
    if (!Array.from(event.dataTransfer.types).includes('Files')) return;
    event.preventDefault();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) setIsDragOver(false);
  };

  const handlePhotoDrop = (event: DragEvent<HTMLDivElement>): void => {
    event.preventDefault();
    dragDepthRef.current = 0;
    setIsDragOver(false);
    const file = Array.from(event.dataTransfer.files).find(isSupportedPhoto);
    if (!file) {
      setError('Drop a JPG, PNG, or WebP photo to open it.');
      return;
    }
    loadPhotoFile(file);
  };

  const selectFilter = (id: Y2kFilterId): void => {
    finishIntensityEdit();
    updateEditSnapshot({ ...currentEditRef.current, filterId: id });
    setRecentFilterIds((current) => [id, ...current.filter((recentId) => recentId !== id)].slice(0, 8));
  };

  const toggleFavorite = (id: Y2kFilterId): void => {
    setFavoriteFilterIds((current) => (
      current.includes(id)
        ? current.filter((favoriteId) => favoriteId !== id)
        : [...current, id]
    ));
  };

  const resetFilter = (): void => {
    finishIntensityEdit();
    updateEditSnapshot({ filterId: DEFAULT_FILTER, intensity: DEFAULT_INTENSITY });
    setComparisonPosition(50);
    setPreviewZoom(1);
    setError('');
  };

  const restoreOriginal = (): void => {
    finishIntensityEdit();
    updateEditSnapshot({ ...currentEditRef.current, intensity: 0 });
    setComparisonPosition(100);
    setError('');
  };

  const exportImage = async (extension: 'png' | 'jpg'): Promise<void> => {
    if (!sourceImage || !originalFile) return;

    setIsExporting(true);
    setError('');
    let nextExportUrl = '';
    try {
      const canvas = document.createElement('canvas');
      canvas.width = sourceImage.naturalWidth;
      canvas.height = sourceImage.naturalHeight;
      const context = canvas.getContext('2d', { willReadFrequently: true });
      if (!context) throw new Error('Your browser could not prepare the full-resolution export.');

      if (extension === 'jpg') {
        context.fillStyle = '#fff';
        context.fillRect(0, 0, canvas.width, canvas.height);
      }
      context.drawImage(sourceImage, 0, 0);
      const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
      await applyY2kFilterInChunks(pixels, filterId, intensity, seed);
      context.putImageData(pixels, 0, 0);

      const mimeType = extension === 'jpg' ? 'image/jpeg' : 'image/png';
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((result) => {
          if (result) resolve(result);
          else reject(new Error('The image could not be exported. Please try again.'));
        }, mimeType, extension === 'jpg' ? 0.94 : undefined);
      });

      nextExportUrl = URL.createObjectURL(blob);
      setExportedUrl(nextExportUrl);
      setExportedExtension(extension);
      const anchor = document.createElement('a');
      const baseName = originalFile.name.replace(/\.[^.]+$/, '').replace(/[<>:"/\\|?*\u0000-\u001f]/g, '-');
      anchor.href = nextExportUrl;
      anchor.download = `${baseName || 'y2k-photo'}-${filterId}.${extension}`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
    } catch (exportError) {
      if (nextExportUrl) URL.revokeObjectURL(nextExportUrl);
      setExportedUrl('');
      setError(exportError instanceof Error
        ? exportError.message
        : 'The full-resolution image could not be exported.');
    } finally {
      setIsExporting(false);
    }
  };

  const runCommand = (command: PhotoEditorCommand): void => {
    setOpenMenu(null);
    switch (command) {
      case 'open-photo':
        photoInputRef.current?.click();
        break;
      case 'save-png':
        void exportImage('png');
        break;
      case 'save-jpg':
        void exportImage('jpg');
        break;
      case 'undo':
        undoEdit();
        break;
      case 'redo':
        redoEdit();
        break;
      case 'reset-edits':
        resetFilter();
        break;
      case 'show-original':
        restoreOriginal();
        break;
      case 'show-before':
        setComparisonPosition(100);
        break;
      case 'show-after':
        setComparisonPosition(0);
        break;
      case 'compare':
        setComparisonPosition(50);
        break;
      case 'zoom-in':
        setPreviewZoom((zoom) => Math.min(2.5, zoom + 0.25));
        break;
      case 'zoom-out':
        setPreviewZoom((zoom) => Math.max(1, zoom - 0.25));
        break;
      case 'zoom-fit':
        setPreviewZoom(1);
        break;
      case 'browse-filters':
        document.getElementById('photo-editor-presets')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        break;
      case 'focus-intensity':
        intensityInputRef.current?.focus();
        break;
      case 'favorite-filter':
        toggleFavorite(filterId);
        break;
      case 'new-grain':
        setSeed(Math.floor(Math.random() * 0xffffffff));
        break;
      case 'show-help':
        setHelpOpen(true);
        break;
      default: {
        const exhaustiveCommand: never = command;
        throw new Error(`Unknown photo editor command: ${exhaustiveCommand}`);
      }
    }
  };

  const usePaintTool = (index: number, command: PhotoEditorCommand): void => {
    setActivePaintTool(index);
    runCommand(command);
  };

  const isPhotoCommandDisabled = (command: PhotoEditorCommand): boolean => {
    if (command === 'undo') return !canUndo;
    if (command === 'redo') return !canRedo;
    return !sourceImage && (
      command === 'save-png'
      || command === 'save-jpg'
      || command === 'reset-edits'
      || command === 'show-original'
      || command === 'show-before'
      || command === 'show-after'
      || command === 'compare'
      || command === 'zoom-in'
      || command === 'zoom-out'
      || command === 'focus-intensity'
    );
  };

  return (
    <section
      className="photo-editor"
      aria-labelledby="photo-editor-title"
      onPointerDown={(event) => {
        if (!(event.target instanceof Element) || !event.target.closest('.photo-editor-window-menu')) setOpenMenu(null);
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          setOpenMenu(null);
          setHelpOpen(false);
        }
      }}
    >
      <header className="photo-editor-heading">
        <p className="eyebrow">YOUR CAMERA-ROLL GLOW-UP</p>
        <h3 id="photo-editor-title">Edit a photo, keep the original</h3>
        <p>Sixteen nostalgic camera looks, processed right here on your device.</p>
      </header>

      {paintWindowOpen ? (
      <div className={`photo-editor-paint-window${paintWindowMaximized ? ' is-maximized' : ''}`}>
        <div className="photo-editor-window-titlebar">
          <span className="photo-editor-window-icon" aria-hidden="true">▰</span>
          <strong>untitled - Paint</strong>
          <div className="photo-editor-window-controls">
            <button type="button" aria-label="Minimize photo preview window" onClick={() => setPaintWindowMinimized(true)}>_</button>
            <button
              type="button"
              aria-label={paintWindowMaximized ? 'Restore photo preview window' : 'Maximize photo preview window'}
              onClick={() => setPaintWindowMaximized((maximized) => !maximized)}
            >{paintWindowMaximized ? '❐' : '□'}</button>
            <button
              type="button"
              aria-label="Close photo preview window"
              onClick={() => {
                setPaintWindowOpen(false);
                setOpenMenu(null);
              }}
            >×</button>
          </div>
        </div>
        {paintWindowMinimized ? (
          <button
            className="photo-editor-window-restore"
            type="button"
            onClick={() => setPaintWindowMinimized(false)}
          >restore photo preview window ↗</button>
        ) : (
        <>
        <div className="photo-editor-window-menu" role="menubar" aria-label="Photo editor menus">
          {(Object.keys(photoEditorMenus) as PhotoEditorMenu[]).map((menu) => (
            <div className="photo-editor-menu-item" key={menu}>
              <button
                type="button"
                role="menuitem"
                aria-haspopup="menu"
                aria-expanded={openMenu === menu}
                aria-controls={`photo-editor-menu-${menu.toLowerCase()}`}
                onClick={() => setOpenMenu((current) => current === menu ? null : menu)}
              >{menu}</button>
              {openMenu === menu && (
                <div className="photo-editor-menu-popover" id={`photo-editor-menu-${menu.toLowerCase()}`} role="menu">
                  {photoEditorMenus[menu].map((item) => (
                    <button
                      type="button"
                      role="menuitem"
                      key={item.command}
                      disabled={isPhotoCommandDisabled(item.command) || (isExporting && (item.command === 'save-png' || item.command === 'save-jpg'))}
                      onClick={() => runCommand(item.command)}
                    >{item.label}</button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
        <div className="photo-editor-toolbar">
          <label className="photo-editor-upload">
            <input
              ref={photoInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
              onChange={handleFileChange}
            />
            <span>{sourceImage ? 'choose another photo' : 'open a photo'}</span>
            <small>JPG · PNG · WEBP</small>
          </label>
          {originalFile && sourceImage && (
            <p className="photo-editor-file">
              {originalFile.name} · {sourceImage.naturalWidth} × {sourceImage.naturalHeight}
            </p>
          )}
        </div>

        <div className="photo-editor-workspace">
          <div className="photo-editor-tools" role="toolbar" aria-label="Photo edit shortcuts">
            {paintTools.map((tool, index) => (
              <button
                className={`photo-editor-tool${activePaintTool === index ? ' is-selected' : ''}`}
                key={`${tool.glyph}-${tool.command}`}
                type="button"
                aria-label={tool.label}
                aria-pressed={activePaintTool === index}
                disabled={isPhotoCommandDisabled(tool.command) || (isExporting && (tool.command === 'save-png' || tool.command === 'save-jpg'))}
                onClick={() => usePaintTool(index, tool.command)}
                title={tool.label}
              >
                {tool.glyph}
              </button>
            ))}
          </div>
          <div
            className={`photo-editor-preview${previewBusy ? ' is-processing' : ''}${isDragOver ? ' is-drag-over' : ''}`}
            onDragEnter={handlePhotoDragEnter}
            onDragOver={handlePhotoDragOver}
            onDragLeave={handlePhotoDragLeave}
            onDrop={handlePhotoDrop}
          >
            {sourceImage ? (
              <>
                <canvas
                  ref={previewCanvasRef}
                  style={{ transform: `scale(${previewZoom})` }}
                  aria-label={`${activeFilter.name} photo preview with before and after comparison`}
                />
                <span className="photo-editor-before-label">BEFORE</span>
                <span className="photo-editor-after-label">AFTER</span>
                {previewBusy && <span className="photo-editor-processing">updating preview…</span>}
              </>
            ) : (
              <div className="photo-editor-empty">
                <span aria-hidden="true">▧</span>
                <strong>DROP IN A FAVORITE</strong>
                <small>Your original stays untouched. Upload or drop a JPG, PNG, or WebP to begin.</small>
              </div>
            )}
            {isDragOver && <span className="photo-editor-drop-hint" role="status">Drop your photo here ✧</span>}
          </div>
        </div>

        <div className="photo-editor-palette" aria-hidden="true">
          {paintPalette.map((color, index) => (
            <span key={`${color}-${index}`} style={{ backgroundColor: color }} />
          ))}
        </div>
        </>
        )}
      </div>
      ) : (
        <button className="photo-editor-window-reopen" type="button" onClick={() => setPaintWindowOpen(true)}>
          reopen Paint preview window <span aria-hidden="true">↗</span>
        </button>
      )}

      <div className="photo-editor-comparison">
        <span>BEFORE</span>
        <label>
          <span className="sr-only">Before and after comparison position</span>
          <input
            type="range"
            min="0"
            max="100"
            value={comparisonPosition}
            disabled={!sourceImage}
            aria-valuetext={`${comparisonPosition}% original photo visible`}
            onChange={(event) => setComparisonPosition(Number(event.currentTarget.value))}
          />
        </label>
        <span>AFTER</span>
      </div>

      <div className="photo-editor-presets" id="photo-editor-presets">
        <div className="photo-editor-subheading">
          <h4>Pick your camera mood</h4>
          <span>{visibleFilters.length} of {y2kFilters.length} looks</span>
        </div>
        <label className="photo-editor-search">
          <span className="sr-only">Search filters by name or category</span>
          <input
            type="search"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.currentTarget.value)}
            placeholder="search filters..."
          />
          <span aria-hidden="true">⌕</span>
        </label>
        <div className="photo-editor-filter-categories" role="group" aria-label="Filter categories">
          {FILTER_CATEGORIES.map((category) => (
            <button
              className={selectedCategory === category ? 'is-selected' : ''}
              key={category}
              type="button"
              aria-pressed={selectedCategory === category}
              onClick={() => setSelectedCategory(category)}
            >
              <FilterCategoryIcon category={category} />
              <span>{category}</span>
            </button>
          ))}
        </div>
        <div className="photo-editor-filter-strip" aria-label={`${selectedCategory} photo filters`}>
          {visibleFilters.map((filter) => (
            <FilterThumbnail
              key={filter.id}
              sourceImage={sourceImage || filterPreviewImage}
              filterId={filter.id}
              intensity={intensity}
              seed={seed}
              selected={filterId === filter.id}
              favorite={favoriteFilterIds.includes(filter.id)}
              onSelect={() => selectFilter(filter.id)}
              onToggleFavorite={() => toggleFavorite(filter.id)}
            />
          ))}
          {visibleFilters.length === 0 && (
            <p className="photo-editor-filter-empty" role="status">
              {selectedCategory === 'Favorites'
                ? 'Tap a heart on any filter to save it here.'
                : selectedCategory === 'Recent'
                  ? 'Choose a filter to start your recent list.'
                  : 'No filters match that search. Try another name.'}
            </p>
          )}
        </div>
        {!sourceImage && (
          <p className={`photo-editor-sample-note${filterPreviewError ? ' has-error' : ''}`} role={filterPreviewError ? 'alert' : undefined}>
            {filterPreviewError || (
              <>
                Sample photo by{' '}
                <a href="https://unsplash.com/photos/LyeduBb2Auk" target="_blank" rel="noreferrer">
                  Roksolana Zasiadko / Unsplash
                </a>
                {' · upload yours to preview each look.'}
              </>
            )}
          </p>
        )}
        <p className="photo-editor-filter-description">{activeFilter.description}</p>
      </div>

      <div className="photo-editor-actions">
        <label className="photo-editor-intensity">
          <span>Filter intensity <output>{intensity}%</output></span>
          <input
            ref={intensityInputRef}
            type="range"
            min="0"
            max="100"
            value={intensity}
            disabled={!sourceImage}
            onPointerDown={() => { intensityGestureRef.current = true; }}
            onPointerUp={finishIntensityEdit}
            onPointerCancel={finishIntensityEdit}
            onKeyDown={() => { intensityGestureRef.current = true; }}
            onKeyUp={finishIntensityEdit}
            onBlur={finishIntensityEdit}
            onChange={(event) => handleIntensityChange(Number(event.currentTarget.value))}
          />
        </label>
        <div className="photo-editor-buttons">
          <button className="photo-editor-reset" type="button" disabled={!canUndo} onClick={undoEdit}>
            undo
          </button>
          <button className="photo-editor-reset" type="button" disabled={!canRedo} onClick={redoEdit}>
            redo
          </button>
          <button className="photo-editor-reset" type="button" disabled={!sourceImage} onClick={resetFilter}>
            reset edits
          </button>
          <button className="photo-editor-reset" type="button" disabled={!sourceImage} onClick={restoreOriginal}>
            show original
          </button>
          <button className="button button-pink" type="button" disabled={!sourceImage || isExporting} onClick={() => exportImage('png')}>
            {isExporting ? 'processing full-size photo…' : 'save full-resolution PNG ↓'}
          </button>
          <button className="button button-dark" type="button" disabled={!sourceImage || isExporting} onClick={() => exportImage('jpg')}>
            {isExporting ? 'processing full-size photo…' : 'save full-resolution JPG ↓'}
          </button>
          {exportedUrl && originalFile && (
            <a
              className="photo-editor-download"
              href={exportedUrl}
              download={`${originalFile.name.replace(/\.[^.]+$/, '').replace(/[<>:"/\\|?*\u0000-\u001f]/g, '-') || 'y2k-photo'}-${filterId}.${exportedExtension}`}
            >
              download edited {exportedExtension.toUpperCase()} again ↓
            </a>
          )}
        </div>
        <p className="photo-editor-performance">Preview is optimized for speed; full-resolution export processes in small browser-friendly chunks. Your source photo is never modified.</p>
      </div>

      {error && <p className="photo-editor-error" role="alert">{error}</p>}
      {storageWarning && <p className="photo-editor-storage-warning" role="status">{storageWarning}</p>}
      {helpOpen && (
        <div className="photo-editor-help" role="dialog" aria-labelledby="photo-editor-help-title">
          <div>
            <p className="eyebrow">QUICK CAMERA GUIDE</p>
            <h4 id="photo-editor-help-title">Your photo stays yours.</h4>
            <p>Open or drop a photo, choose a look, and tune its intensity. Undo and redo filter changes, compare with the original, then save a full-resolution PNG or JPG. Everything runs in this browser.</p>
          </div>
          <button type="button" onClick={() => setHelpOpen(false)}>got it ✧</button>
        </div>
      )}
    </section>
  );
}
