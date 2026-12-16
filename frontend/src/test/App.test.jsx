import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { formatCurrency } from '../utils/formatters';
import ProductCard from '../components/common/ProductCard';
import CartPage from '../pages/CartPage';
import LoginPage from '../pages/LoginPage';
import { ToastProvider } from '../context/ToastContext';

const mockAddToCart = vi.fn();
const mockToggleWishlist = vi.fn();

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    user: null,
    isAuthenticated: false,
    isAdmin: false,
    loading: false,
    login: vi.fn(),
  }),
}));

vi.mock('../context/CartContext', () => ({
  useCart: () => ({
    cart: {
      items: [],
      itemCount: 0,
      subtotal: 0,
      discountAmount: 0,
      shippingAmount: 0,
      taxAmount: 0,
      totalAmount: 0,
    },
    addToCart: mockAddToCart,
    updateQuantity: vi.fn(),
    removeItem: vi.fn(),
    applyCoupon: vi.fn(),
    removeCoupon: vi.fn(),
  }),
}));

vi.mock('../context/WishlistContext', () => ({
  useWishlist: () => ({
    items: [],
    isWishlisted: () => false,
    toggleWishlist: mockToggleWishlist,
  }),
}));

function renderWithProviders(ui) {
  return render(
    <MemoryRouter>
      <ToastProvider>{ui}</ToastProvider>
    </MemoryRouter>
  );
}

describe('KOVA Frontend Component & Utility Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('formats INR currency accurately', () => {
    expect(formatCurrency(24999)).toMatch(/₹24,999/);
  });

  it('renders ProductCard with discount badge and triggers add to bag', async () => {
    const product = {
      id: 'p1',
      name: 'KOVA Reference ANC-01 Headphones',
      slug: 'kova-reference-anc-01',
      price: 24999,
      compareAtPrice: 29999,
      discountPercentage: 17,
      inStock: true,
      stockQuantity: 10,
      lowStock: false,
      avgRating: 4.9,
      reviewCount: 12,
      category: { name: 'Acoustic Audio' },
      primaryImage: '/api/uploads/local/seed/prod-headphones.jpg',
    };

    renderWithProviders(<ProductCard product={product} />);
    expect(screen.getByText('KOVA Reference ANC-01 Headphones')).toBeInTheDocument();
    expect(screen.getByText('-17%')).toBeInTheDocument();

    const addBtn = screen.getByRole('button', { name: /add/i });
    fireEvent.click(addBtn);
    await waitFor(() => {
      expect(mockAddToCart).toHaveBeenCalledWith(product, 1);
    });
  });

  it('disables Add button when product is out of stock', () => {
    const outProduct = {
      id: 'p2',
      name: 'Sold Out Lamp',
      slug: 'sold-out-lamp',
      price: 11499,
      discountPercentage: 0,
      inStock: false,
      stockQuantity: 0,
      reviewCount: 0,
    };
    renderWithProviders(<ProductCard product={outProduct} />);
    expect(screen.getByText('Out of Stock')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /sold out/i })).toBeDisabled();
  });

  it('renders empty state on CartPage when bag has no items', () => {
    renderWithProviders(<CartPage />);
    expect(screen.getByText(/your shopping bag is empty/i)).toBeInTheDocument();
  });

  it('fills demo customer credentials on LoginPage', () => {
    render(
      <MemoryRouter initialEntries={['/login']}>
        <ToastProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
          </Routes>
        </ToastProvider>
      </MemoryRouter>
    );

    fireEvent.click(screen.getByText(/fill demo customer credentials/i));
    expect(screen.getByPlaceholderText('you@example.com')).toHaveValue('aarav.mehta@example.com');
  });
});
