import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';

// ── Mock Data ────────────────────────────────────────────────────────────────
const mockImages = [
  { url: 'https://example.com/dog1.jpg', filename: 'dog1.jpg' },
  { url: 'https://example.com/dog2.jpg', filename: 'dog2.jpg' },
  { url: 'https://example.com/dog3.jpg', filename: 'dog3.jpg' },
];

// ── Mock fetch globally ──────────────────────────────────────────────────────
beforeEach(() => {
  global.fetch = jest.fn();
  jest.useFakeTimers(); // control auto-play timer
});

afterEach(() => {
  jest.clearAllMocks();
  jest.useRealTimers();
  document.body.style.overflow = ''; // reset body scroll after each test
});

// ── Helper: mock a successful fetch ─────────────────────────────────────────
function mockFetchSuccess(data = mockImages) {
  global.fetch.mockResolvedValueOnce({
    json: () => Promise.resolve(data),
  });
}

// ── Helper: mock a failed fetch ──────────────────────────────────────────────
function mockFetchFailure() {
  global.fetch.mockRejectedValueOnce(new Error('Network error'));
}


// ════════════════════════════════════════════════════════════════════════════
// 1. LOADING STATE
// ════════════════════════════════════════════════════════════════════════════
describe('Loading State', () => {
  test('shows loading spinner while fetching images', () => {
    // fetch never resolves → stays in loading state
    global.fetch.mockReturnValueOnce(new Promise(() => {}));
    render(<App />);

    expect(screen.getByText(/loading gallery/i)).toBeInTheDocument();
  });
});


// ════════════════════════════════════════════════════════════════════════════
// 2. ERROR STATE
// ════════════════════════════════════════════════════════════════════════════
describe('Error State', () => {
  test('shows error message when fetch fails', async () => {
    mockFetchFailure();
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText(/failed to connect to wordpress/i)).toBeInTheDocument();
    });
  });
});


// ════════════════════════════════════════════════════════════════════════════
// 3. EMPTY GALLERY
// ════════════════════════════════════════════════════════════════════════════
describe('Empty Gallery', () => {
  test('shows "No images found" when API returns empty array', async () => {
    mockFetchSuccess([]);
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText(/no images found in gallery/i)).toBeInTheDocument();
    });
  });
});


// ════════════════════════════════════════════════════════════════════════════
// 4. GALLERY RENDERS SUCCESSFULLY
// ════════════════════════════════════════════════════════════════════════════
describe('Gallery Render', () => {
  test('renders heading after images load', async () => {
    mockFetchSuccess();
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText(/gallerypups/i)).toBeInTheDocument();
    });
  });

  test('renders first image in the slider', async () => {
    mockFetchSuccess();
    render(<App />);

    await waitFor(() => {
      const sliderImg = screen.getAllByRole('img')[0];
      expect(sliderImg).toHaveAttribute('src', mockImages[0].url);
    });
  });

  test('shows correct counter "1 / 3"', async () => {
    mockFetchSuccess();
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('1 / 3')).toBeInTheDocument();
    });
  });

  test('renders thumbnail strip with all images', async () => {
    mockFetchSuccess();
    render(<App />);

    await waitFor(() => {
      // slider image (1) + thumbnails (3) = 4 total img tags
      const allImgs = screen.getAllByRole('img');
      expect(allImgs.length).toBeGreaterThanOrEqual(mockImages.length);
    });
  });
});


// ════════════════════════════════════════════════════════════════════════════
// 5. SLIDER NAVIGATION
// ════════════════════════════════════════════════════════════════════════════
describe('Slider Navigation', () => {
  test('clicking next arrow moves to second image', async () => {
    mockFetchSuccess();
    render(<App />);

    await waitFor(() => screen.getByText('1 / 3'));

    const nextBtn = screen.getByText('→');
    fireEvent.click(nextBtn);

    expect(screen.getByText('2 / 3')).toBeInTheDocument();
  });

  test('clicking prev arrow wraps around to last image', async () => {
    mockFetchSuccess();
    render(<App />);

    await waitFor(() => screen.getByText('1 / 3'));

    const prevBtn = screen.getByText('←');
    fireEvent.click(prevBtn);

    expect(screen.getByText('3 / 3')).toBeInTheDocument();
  });

  test('clicking a dot navigates to that image', async () => {
    mockFetchSuccess();
    render(<App />);

    await waitFor(() => screen.getByText('1 / 3'));

    const dots = document.querySelectorAll('.dot');
    fireEvent.click(dots[2]); // click 3rd dot

    expect(screen.getByText('3 / 3')).toBeInTheDocument();
  });

  test('auto-play advances to next image after 4 seconds', async () => {
    mockFetchSuccess();
    render(<App />);

    await waitFor(() => screen.getByText('1 / 3'));

    act(() => {
      jest.advanceTimersByTime(4000);
    });

    expect(screen.getByText('2 / 3')).toBeInTheDocument();
  });
});


// ════════════════════════════════════════════════════════════════════════════
// 6. LIGHTBOX OPEN / CLOSE
// ════════════════════════════════════════════════════════════════════════════
describe('Lightbox', () => {
  test('opens lightbox when slider image is clicked', async () => {
    mockFetchSuccess();
    render(<App />);

    await waitFor(() => screen.getByText('1 / 3'));

    const sliderImg = screen.getAllByRole('img')[0];
    fireEvent.click(sliderImg);

    expect(document.querySelector('.lightbox-overlay')).toBeInTheDocument();
  });

  test('closes lightbox when close button is clicked', async () => {
    mockFetchSuccess();
    render(<App />);

    await waitFor(() => screen.getByText('1 / 3'));

    // Open lightbox
    fireEvent.click(screen.getAllByRole('img')[0]);
    expect(document.querySelector('.lightbox-overlay')).toBeInTheDocument();

    // Close it
    const closeBtn = screen.getByText('✕');
    fireEvent.click(closeBtn);

    expect(document.querySelector('.lightbox-overlay')).not.toBeInTheDocument();
  });

  test('closes lightbox when overlay background is clicked', async () => {
    mockFetchSuccess();
    render(<App />);

    await waitFor(() => screen.getByText('1 / 3'));

    fireEvent.click(screen.getAllByRole('img')[0]); // open
    const overlay = document.querySelector('.lightbox-overlay');
    fireEvent.click(overlay); // click backdrop

    expect(document.querySelector('.lightbox-overlay')).not.toBeInTheDocument();
  });

  test('closes lightbox on Escape key', async () => {
    mockFetchSuccess();
    render(<App />);

    await waitFor(() => screen.getByText('1 / 3'));

    fireEvent.click(screen.getAllByRole('img')[0]); // open
    fireEvent.keyDown(window, { key: 'Escape' });

    await waitFor(() => {
      expect(document.querySelector('.lightbox-overlay')).not.toBeInTheDocument();
    });
  });

  test('lightbox navigates forward with ArrowRight key', async () => {
    mockFetchSuccess();
    render(<App />);

    await waitFor(() => screen.getByText('1 / 3'));

    fireEvent.click(screen.getAllByRole('img')[0]); // open at index 0
    fireEvent.keyDown(window, { key: 'ArrowRight' });

    // lightbox footer counter should now show 2 / 3
    await waitFor(() => {
      const counters = screen.getAllByText(/\/ 3/);
      expect(counters.some(el => el.textContent === '2 / 3')).toBe(true);
    });
  });

  test('body scroll is disabled when lightbox opens', async () => {
    mockFetchSuccess();
    render(<App />);

    await waitFor(() => screen.getByText('1 / 3'));

    fireEvent.click(screen.getAllByRole('img')[0]);
    expect(document.body.style.overflow).toBe('hidden');
  });

  test('body scroll is restored when lightbox closes', async () => {
    mockFetchSuccess();
    render(<App />);

    await waitFor(() => screen.getByText('1 / 3'));

    fireEvent.click(screen.getAllByRole('img')[0]); // open
    fireEvent.click(screen.getByText('✕'));          // close

    expect(document.body.style.overflow).toBe('');
  });

  test('clicking thumbnail inside lightbox changes image', async () => {
    mockFetchSuccess();
    render(<App />);

    await waitFor(() => screen.getByText('1 / 3'));

    fireEvent.click(screen.getAllByRole('img')[0]); // open lightbox

    const lightboxThumbs = document.querySelectorAll('.lightbox-thumb');
    fireEvent.click(lightboxThumbs[2]); // click 3rd thumb

    await waitFor(() => {
      const counters = screen.getAllByText(/\/ 3/);
      expect(counters.some(el => el.textContent === '3 / 3')).toBe(true);
    });
  });
});


// ════════════════════════════════════════════════════════════════════════════
// 7. AUTO-PLAY PAUSES WHEN LIGHTBOX IS OPEN
// ════════════════════════════════════════════════════════════════════════════
describe('Auto-play behavior', () => {
 test('auto-play is paused when lightbox is open', async () => {
  mockFetchSuccess();
  render(<App />);

  await waitFor(() => screen.getByText('1 / 3'));

  // open lightbox
  fireEvent.click(screen.getAllByRole('img')[0]);

  act(() => {
    jest.advanceTimersByTime(8000);
  });

  // ✅ target the slider counter specifically, not the lightbox counter
  expect(document.querySelector('.counter')).toHaveTextContent('1 / 3');
});
});