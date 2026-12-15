
import { useEffect, useState } from "react";
import "./App.css";

const API = "https://dummyjson.com";
const LIMIT = 10;

function App() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");

  const [page, setPage] = useState(0);
  const [total, setTotal] = useState(0);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [selectedProduct, setSelectedProduct] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // Fetch categories
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await fetch(`${API}/products/category-list`);

        if (!response.ok) {
          throw new Error("Unable to load categories.");
        }

        const data = await response.json();
        setCategories(data);
      } catch (err) {
        console.error("Category error:", err);
      }
    };

    fetchCategories();
  }, []);

  // Fetch products
  useEffect(() => {
    const controller = new AbortController();

    const fetchProducts = async () => {
      setLoading(true);
      setError("");

      let url = `${API}/products?limit=${LIMIT}&skip=${page * LIMIT}`;

      if (search) {
        url = `${API}/products/search?q=${encodeURIComponent(search)}&limit=${LIMIT}&skip=${page * LIMIT}`;
      } else if (category) {
        url = `${API}/products/category/${encodeURIComponent(category)}?limit=${LIMIT}&skip=${page * LIMIT}`;
      }

      try {
        const response = await fetch(url, {
          signal: controller.signal
        });

        if (!response.ok) {
          throw new Error("Unable to fetch products.");
        }

        const data = await response.json();

        setProducts(data.products || []);
        setTotal(data.total || 0);

      } catch (err) {
        if (err.name !== "AbortError") {
          setProducts([]);
          setTotal(0);
          setError("Sorry! Unable to load products. Please try again.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchProducts();

    return () => controller.abort();
  }, [search, category, page]);

  // Search products when Enter is pressed
  const handleSearch = (e) => {
    e.preventDefault();
    setPage(0);
    setSearch(searchInput.trim());
  };

  // Filter by category
  const handleCategory = (e) => {
    setCategory(e.target.value);
    setSearch("");
    setSearchInput("");
    setPage(0);
  };

  // Clear search and category
  const clearFilters = () => {
    setSearch("");
    setSearchInput("");
    setCategory("");
    setPage(0);
  };

  // Open product details
  const openProduct = async (id) => {
    setSelectedProduct(null);
    setDetailLoading(true);

    try {
      const response = await fetch(`${API}/products/${id}`);

      if (!response.ok) {
        throw new Error("Unable to load product details.");
      }

      const data = await response.json();
      setSelectedProduct(data);

    } catch (err) {
      setError("Unable to load product details. Please try again.");
    } finally {
      setDetailLoading(false);
    }
  };

  const discountedPrice = (price, discount) => {
    return (price - (price * discount / 100)).toFixed(2);
  };

  const totalPages = Math.ceil(total / LIMIT);

  return (
    <div className="app">

      {/* Header */}
      <header className="header">
        <div className="header-content">
          <div className="logo">
            <span className="logo-icon">S</span>
            <span>Shop<span className="logo-highlight">Zone</span></span>
          </div>

          <span className="header-tag">PRODUCT CATALOG</span>
        </div>
      </header>

      <main className="container">

        {/* Hero */}
        <section className="hero">
          <div>
            <span className="hero-label">DISCOVER OUR COLLECTION</span>
            <h1>Find your perfect product.</h1>
            <p>Explore products, compare prices and discover great deals.</p>
          </div>
          <div className="hero-icon">🛍️</div>
        </section>

        {/* Search and category */}
        <section className="filter-section">

          <form className="search-box" onSubmit={handleSearch}>
            <span>🔍</span>

            <input
              type="search"
              placeholder="Search products..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />

            <button type="submit">Search</button>
          </form>

          <select
            className="category-select"
            value={category}
            onChange={handleCategory}
          >
            <option value="">All Categories</option>

            {categories.map((item) => (
              <option key={item} value={item}>
                {item.replaceAll("-", " ")}
              </option>
            ))}
          </select>

          {(search || category) && (
            <button className="clear-btn" onClick={clearFilters}>
              Clear filters ✕
            </button>
          )}

        </section>

        {/* Product heading */}
        <section className="products-heading">
          <div>
            <h2>
              {search
                ? `Search results for "${search}"`
                : category
                  ? category.replaceAll("-", " ")
                  : "All Products"}
            </h2>

            <p>
              {loading ? "Loading products..." : `${total} products found`}
            </p>
          </div>
        </section>

        {/* Loading */}
        {loading && (
          <div className="status-message">
            <div className="spinner"></div>
            <p>Loading...</p>
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="status-message error-box">
            <span>⚠️</span>
            <p>{error}</p>
            <button onClick={() => setPage(page)}>Try Again</button>
          </div>
        )}

        {/* Empty */}
        {!loading && !error && products.length === 0 && (
          <div className="status-message">
            <div className="empty-icon">📦</div>
            <h3>No products found</h3>
            <p>Try another search or choose a different category.</p>
            <button onClick={clearFilters}>View all products</button>
          </div>
        )}

        {/* Products */}
        {!loading && !error && products.length > 0 && (
          <>
            <section className="product-grid">

              {products.map((product) => (
                <article
                  className="product-card"
                  key={product.id}
                  onClick={() => openProduct(product.id)}
                  tabIndex={0}
                  role="button"
                  onKeyDown={(e) => {
                    if (e.key === "Enter") openProduct(product.id);
                  }}
                  aria-label={`View ${product.title}`}
                >

                  <div className="product-image">
                    <img
                      src={product.thumbnail}
                      alt={product.title}
                      loading="lazy"
                    />

                    <span className="discount-badge">
                      -{Math.round(product.discountPercentage)}%
                    </span>

                    {product.stock < 10 && (
                      <span className="stock-badge">
                        Only {product.stock} left!
                      </span>
                    )}
                  </div>

                  <div className="product-info">

                    <span className="product-category">
                      {product.category.replaceAll("-", " ")}
                    </span>

                    <h3>{product.title}</h3>

                    <div className="rating">
                      ⭐ {product.rating}
                    </div>

                    <div className="price-section">
                      <strong>
                        ${discountedPrice(
                          product.price,
                          product.discountPercentage
                        )}
                      </strong>

                      <del>${product.price.toFixed(2)}</del>
                    </div>

                    <button
                      className="view-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        openProduct(product.id);
                      }}
                    >
                      View Details →
                    </button>

                  </div>
                </article>
              ))}

            </section>

            {/* Pagination */}
            <div className="pagination">

              <button
                onClick={() => setPage((prev) => prev - 1)}
                disabled={page === 0 || loading}
              >
                ← Previous
              </button>

              <span>
                Page {page + 1} of {totalPages}
              </span>

              <button
                onClick={() => setPage((prev) => prev + 1)}
                disabled={(page + 1) * LIMIT >= total || loading}
              >
                Next →
              </button>

            </div>
          </>
        )}

      </main>

      {/* Product details popup */}
      {(selectedProduct || detailLoading) && (
        <div
          className="modal-overlay"
          onClick={() => {
            setSelectedProduct(null);
            setDetailLoading(false);
          }}
        >
          <div
            className="modal"
            onClick={(e) => e.stopPropagation()}
          >

            <button
              className="close-btn"
              onClick={() => {
                setSelectedProduct(null);
                setDetailLoading(false);
              }}
            >
              ✕
            </button>

            {detailLoading ? (
              <div className="status-message">
                <p>Loading product details...</p>
              </div>
            ) : selectedProduct && (
              <div className="detail-content">

                <div className="detail-image">
                  <img
                    src={selectedProduct.thumbnail}
                    alt={selectedProduct.title}
                  />
                </div>

                <div className="detail-info">
                  <span className="product-category">
                    {selectedProduct.category}
                  </span>

                  <h2>{selectedProduct.title}</h2>

                  <p>{selectedProduct.description}</p>

                  <div className="rating">
                    ⭐ {selectedProduct.rating} / 5
                  </div>

                  <div className="price-section detail-price">
                    <strong>
                      ${discountedPrice(
                        selectedProduct.price,
                        selectedProduct.discountPercentage
                      )}
                    </strong>
                    <del>${selectedProduct.price.toFixed(2)}</del>
                  </div>

                  <p className="detail-stock">
                    {selectedProduct.stock < 10
                      ? `Only ${selectedProduct.stock} left!`
                      : `In stock: ${selectedProduct.stock}`}
                  </p>

                  <p><b>Brand:</b> {selectedProduct.brand || "N/A"}</p>
                  <p><b>SKU:</b> {selectedProduct.sku || "N/A"}</p>

                </div>

              </div>
            )}

          </div>
        </div>
      )}

      <footer>
        <p>© 2026 ShopZone | Powered by DummyJSON API</p>
      </footer>

    </div>
  );
}

export default App;
