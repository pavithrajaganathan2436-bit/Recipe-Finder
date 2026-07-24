import React, { useState, useEffect, createContext, useContext } from "react";
import { BrowserRouter, Routes, Route, Link, useParams } from "react-router-dom";

// -------------------- Favorites Context --------------------
const FavoritesContext = createContext();

function FavoritesProvider({ children }) {
  const [favorites, setFavorites] = useState(
    JSON.parse(localStorage.getItem("favorites")) || []
  );

  const addFavorite = (recipe) => {
    const updated = [...favorites, recipe];
    setFavorites(updated);
    localStorage.setItem("favorites", JSON.stringify(updated));
  };

  const removeFavorite = (id) => {
    const updated = favorites.filter((r) => r.id !== id);
    setFavorites(updated);
    localStorage.setItem("favorites", JSON.stringify(updated));
  };

  return (
    <FavoritesContext.Provider value={{ favorites, addFavorite, removeFavorite }}>
      {children}
    </FavoritesContext.Provider>
  );
}

const useFavorites = () => useContext(FavoritesContext);

// -------------------- Components --------------------
function SearchBar({ onSearch }) {
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (query.trim()) {
      onSearch(query);
      setSuggestions([]);
    }
  };

  useEffect(() => {
    if (query.length > 2) {
      fetch(
        `https://api.spoonacular.com/recipes/autocomplete?query=${query}&number=5&apiKey=268c0596d5bb42ef89cc43891a27b229`
      )
        .then((res) => res.json())
        .then((data) => setSuggestions(data))
        .catch(() => setSuggestions([]));
    } else {
      setSuggestions([]);
    }
  }, [query]);

  return (
    <div className="p-6">
      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="text"
          placeholder="🍕 Search delicious recipes..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="flex-1 border rounded-lg p-3 focus:ring-2 focus:ring-orange-400 outline-none shadow"
        />
        <button className="bg-gradient-to-r from-orange-500 to-red-500 text-white px-5 py-2 rounded-lg shadow hover:scale-105 transition">
          Search
        </button>
      </form>
      {suggestions.length > 0 && (
        <ul className="bg-white shadow rounded mt-3">
          {suggestions.map((s) => (
            <li
              key={s.id}
              className="p-2 hover:bg-orange-100 cursor-pointer"
              onClick={() => {
                setQuery(s.title);
                onSearch(s.title);
                setSuggestions([]);
              }}
            >
              {s.title}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function RecipeCard({ recipe }) {
  const { favorites, addFavorite, removeFavorite } = useFavorites();
  const isFavorite = favorites.some((r) => r.id === recipe.id);

  return (
    <div className="bg-white dark:bg-gray-800 shadow-lg rounded-xl p-4 transform hover:scale-105 hover:shadow-2xl transition duration-300">
      <img
        src={recipe.image}
        alt={recipe.title}
        className="rounded-lg mb-3 w-full h-48 object-cover"
      />
      <h2 className="font-bold text-lg text-gray-800 dark:text-white">
        {recipe.title}
      </h2>
      <div className="flex justify-between mt-3">
        <Link
          to={`/recipe/${recipe.id}`}
          className="text-orange-600 hover:underline"
        >
          View Details
        </Link>
        {isFavorite ? (
          <button
            onClick={() => removeFavorite(recipe.id)}
            className="text-red-500 animate-pulse"
          >
            ❤️ Remove
          </button>
        ) : (
          <button
            onClick={() => addFavorite(recipe)}
            className="text-green-600 hover:text-orange-600 transition"
          >
            💚 Save
          </button>
        )}
      </div>
    </div>
  );
}

function RecipeList({ recipes }) {
  if (!recipes || recipes.length === 0) {
    return (
      <p className="p-6 text-gray-600 text-center">
        🍳 No recipes found. Try another search!
      </p>
    );
  }
  return (
    <div className="grid md:grid-cols-3 gap-6 p-6">
      {recipes.map((recipe) => (
        <RecipeCard key={recipe.id} recipe={recipe} />
      ))}
    </div>
  );
}

// -------------------- Pages --------------------
function Home() {
  const [recipes, setRecipes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const searchRecipes = async (query) => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(
        `https://api.spoonacular.com/recipes/complexSearch?query=${query}&number=9&apiKey=268c0596d5bb42ef89cc43891a27b229`
      );
      const data = await res.json();
      if (data.results) {
        setRecipes(data.results);
      } else {
        setRecipes([]);
        setError("No recipes found.");
      }
    } catch {
      setError("Failed to fetch recipes. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <SearchBar onSearch={searchRecipes} />
      {loading && (
        <p className="p-4 text-orange-600 animate-bounce">Loading recipes...</p>
      )}
      {error && <p className="p-4 text-red-600">{error}</p>}
      <RecipeList recipes={recipes} />
    </div>
  );
}

function RecipePage() {
  const { id } = useParams();
  const [recipe, setRecipe] = useState(null);

  useEffect(() => {
    const fetchRecipe = async () => {
      try {
        const res = await fetch(
          `https://api.spoonacular.com/recipes/${id}/information?apiKey=268c0596d5bb42ef89cc43891a27b229`
        );
        const data = await res.json();
        setRecipe(data);
      } catch {
        setRecipe(null);
      }
    };
    fetchRecipe();
  }, [id]);

  if (!recipe) return <p className="p-4">Loading...</p>;

  return (
    <div className="p-6 max-w-3xl mx-auto bg-white dark:bg-gray-800 rounded-xl shadow-lg">
      <h1 className="text-3xl font-bold text-orange-600">{recipe.title}</h1>
      <img
        src={recipe.image}
        alt={recipe.title}
        className="rounded-lg my-4 w-full"
      />
      <h2 className="text-xl font-semibold text-gray-700 dark:text-white">
        🥗 Ingredients:
      </h2>
      <ul className="list-disc ml-6 text-gray-600 dark:text-gray-300">
        {recipe.extendedIngredients?.map((ing) => (
          <li key={ing.id}>{ing.original}</li>
        ))}
      </ul>
      <h2 className="text-xl font-semibold mt-4 text-gray-700 dark:text-white">
        🍽️ Instructions:
      </h2>
      <p className="text-gray-600 dark:text-gray-300">
        {recipe.instructions || "No instructions available."}
      </p>
    </div>
  );
}

function FavoritesPage() {
  const { favorites } = useFavorites();

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4 text-orange-600">💖 Your Favorites</h1>
      {favorites.length === 0 ? (
        <p>No favorites yet.</p>
      ) : (
        <div className="grid md:grid-cols-3 gap-6">
          {favorites.map((recipe) => (
            <RecipeCard key={recipe.id} recipe={recipe} />
          ))}
        </div>
      )}
    </div>
  );
}

// -------------------- App --------------------
export default function App() {
  const [darkMode, setDarkMode] = useState(false);

  return (
    <BrowserRouter>
      <FavoritesProvider>
        <div
          className={
            darkMode
              ? "bg-gray-900 text-white min-h-screen"
              : "bg-gradient-to-br from-yellow-50 via-orange-100 to-red-50 min-h-screen"
          }
        >
          {/* Navbar */}
          <nav className="bg-gradient-to-r from-orange-500 to-red-500 text-white p-4 flex justify-between shadow-lg">
            <Link
              to="/"
              className="font-bold text-xl tracking-wide hover:text-yellow-300 transition"
            >
              🍴 Recipe Finder
            </Link>
            <div className="space-x-4 flex items-center">
              <Link to="/" className="hover:text-yellow-200 transition">
                Home
              </Link>
              <Link to="/favorites" className="hover:text-yellow-200 transition">
                Favorites
              </Link>
              <button
                onClick={() => setDarkMode(!darkMode)}
                className="ml-4 bg-gray-800 px-3 py-1 rounded-lg shadow hover:bg-gray-700 transition"
              >
                {darkMode ? "☀️ Light" : "🌙 Dark"}
              </button>
            </div>
          </nav>

          {/* Routes */}
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/recipe/:id" element={<RecipePage />} />
            <Route path="/favorites" element={<FavoritesPage />} />
          </Routes>
        </div>
      </FavoritesProvider>
    </BrowserRouter>
  );
}
