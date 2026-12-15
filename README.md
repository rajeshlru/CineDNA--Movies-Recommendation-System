# 🎬 CINE-DNA — AI-Powered Movie Recommendation System

![CINE-DNA Welcome](./Welcome.png)

<h3 align="center">Discover Movies Beyond Your Taste.</h3>

An intelligent movie recommendation platform that understands your cinematic preferences and helps you discover movies that match your vibe.

![Machine Learning](https://img.shields.io/badge/Project-Machine%20Learning-blueviolet?style=for-the-badge)
![AI Recommendations](https://img.shields.io/badge/AI-Movie%20Recommendations-red?style=for-the-badge)
![Status](https://img.shields.io/badge/Status-Active-success?style=for-the-badge)

---

## 🌟 About CINE-DNA

**CINE-DNA** is an AI-powered movie recommendation system designed to make movie discovery more intelligent, personalized, and enjoyable.

Instead of manually searching through thousands of movies, CINE-DNA helps users discover films based on their interests, preferences, genres, and cinematic taste.

The project combines **Machine Learning, Natural Language Processing (NLP), and a modern web application** to deliver an interactive movie discovery experience.

Its recommendation engine uses **TF-IDF Vectorization and Cosine Similarity** to understand movie descriptions and identify movies with similar content.

## ✨ Key Features

- 🎥 **Smart Movie Recommendations** – Content-based movie recommendations.
- 🔍 **Intelligent Search** – Search and explore movies.
- 🧬 **Movie DNA Blending** – Combine movie preferences to discover similar films.
- 🎭 **Vibe-Based Discovery** – Explore movies based on moods and preferences.
- 👤 **User Authentication** – Sign in and create an account.
- 👀 **Guest Experience** – Explore without creating an account.
- ❤️ **Watchlist** – Save movies for later.
- 📊 **Insights** – Explore movie-related insights.
- 🕘 **History** – Track movie discovery activity.
- 👤 **User Profile** – Manage your profile and preferences.
- 📱 **Responsive UI** – Interactive desktop and mobile experience.

---

# 📸 Application Screenshots

## 1. Authentication & Guest Experience

| Sign In | Sign Up | Guest Experience |
|:---:|:---:|:---:|
| ![Sign In](./SignIn.png) | ![Sign Up](./SignUp.png) | ![Guest](./Guest.png) |

## 2. Welcome Experience

![Welcome Page](./Welcome.png)

## 3. Discover Movies

![Discover Page](./DiscoverPage.png)

## 4. Movie Search

![Search Box](./SearchBox.png)

## 5. Movie DNA Blending

![Blend Page](./BlendPage.png)

## 6. Recommendations

![Recommendations](./RecommendationsPage.png)

## 7. Vibe-Based Discovery

![Vibe Discovery](./VibePage.png)

## 8. Watchlist

![Watchlist](./WatchListPage.png)

## 9. User Profile

![User Profile](./UserProfilePage.png)

## 10. Movie Discovery History

![History](./HistoryPage.png)

## 11. Movie Insights

![Insights](./InsightsPage.png)

## 12. How It Works

![How It Works](./HowItWorksPage.png)

## 13. Backend Status

![Backend Status](./Backend%20Status.png)

---

# 🧠 Machine Learning Recommendation Engine

CINE-DNA uses **Content-Based Filtering** to identify movies with similar characteristics.

The recommendation engine analyzes movie descriptions, genres, and taglines to generate meaningful textual representations.

### 📂 Dataset

The recommendation model uses the `movies_metadata.csv` dataset.

Important features:

| Feature | Description |
|---|---|
| `title` | Movie title |
| `overview` | Movie description |
| `genres` | Movie genres |
| `tagline` | Movie tagline |
| `vote_average` | Average rating |
| `popularity` | Movie popularity |

### ⚙️ Machine Learning Workflow

**1. Data Collection and Exploration**

- Load the dataset using Pandas.
- Explore dataset dimensions and columns.
- Analyze missing values.

**2. Data Cleaning and Preprocessing**

- Remove duplicate records.
- Handle missing movie titles.
- Fill missing overviews and taglines.
- Extract genre names.

**3. Feature Engineering**

Combine movie overview, genres, and taglines into a single textual feature called `tags`.

```python
df['tags'] = (
    df['overview'] + " " +
    df['genres'] + " " +
    df['tagline']
)
```

**4. Natural Language Processing (NLP)**

- Convert text into lowercase.
- Remove punctuation and special characters.
- Remove English stopwords.
- Apply WordNet Lemmatization.

**5. TF-IDF Vectorization**

Convert preprocessed movie descriptions into numerical feature vectors.

```python
tfidf = TfidfVectorizer(
    max_features=50000,
    ngram_range=(1, 2),
    stop_words='english'
)

tfidf_matrix = tfidf.fit_transform(df['tags'])
```

**6. Cosine Similarity**

Calculate similarity between movie feature vectors.

```python
from sklearn.metrics.pairwise import cosine_similarity

sim_score = cosine_similarity(
    tfidf_matrix[idx],
    tfidf_matrix
).flatten()
```

**7. Movie Recommendation**

Identify similar movies and return Top-N recommendations.

```python
def recommend(title, n=10):

    if title not in indices:
        return ['Movie not found']

    idx = indices[title]

    sim_score = cosine_similarity(
        tfidf_matrix[idx],
        tfidf_matrix
    ).flatten()

    similar_idx = sim_score.argsort()[::-1][1:n+1]

    return df['title'].iloc[similar_idx]
```

Example:

```python
recommend('Avatar', 12)
```

### 💾 Saved Model Artifacts

| File | Purpose |
|---|---|
| `tfidf_matrix.pkl` | Stores TF-IDF feature matrix |
| `tfidf.pkl` | Stores trained TF-IDF vectorizer |
| `indices.pkl` | Stores movie title-to-index mappings |
| `df.pkl` | Stores processed movie dataset |

---

# 🔄 Project Workflow

```text
          Movie Metadata Dataset
                    |
                    ▼
            Data Preprocessing
                    |
                    ▼
            Feature Engineering
                    |
                    ▼
              NLP Processing
                    |
                    ▼
             TF-IDF Vectorizer
                    |
                    ▼
           Movie Feature Vectors
                    |
                    ▼
             Cosine Similarity
                    |
                    ▼
         Similar Movie Identification
                    |
                    ▼
           Top-N Recommendations
                    |
                    ▼
             CINE-DNA Application
```

---

# 🛠️ Technology Stack

### Machine Learning & Data Science

- Python
- NumPy
- Pandas
- Scikit-learn
- NLTK
- Matplotlib
- Seaborn
- Pickle

### Frontend

- React.js
- JavaScript
- HTML5
- CSS3
- React Router

### Movie Data & Integration

- OMDb API
- Movie Metadata Dataset

### Development Tools

- Visual Studio Code
- Jupyter Notebook
- Git & GitHub
- Postman

---

# 🚀 Getting Started

### 1. Clone the Repository

```bash
git clone https://github.com/rajeshlru/CineDNA--Movies-Recommendation-System.git
```

### 2. Navigate to the Project

```bash
cd CineDNA--Movies-Recommendation-System
```

### 3. Install Dependencies

Navigate to the frontend directory containing `package.json`.

```bash
npm install
```

### 4. Configure Environment Variables

Create the required environment configuration file and add your API credentials and backend configuration according to the project setup.

**Important:** Never upload API keys or private credentials to GitHub.

### 5. Start the Application

```bash
npm run dev
```

---

# 🎯 Project Objectives

- Build an intelligent movie recommendation system using Machine Learning.
- Apply NLP techniques to movie descriptions.
- Implement content-based filtering using TF-IDF and Cosine Similarity.
- Develop an interactive movie discovery platform.
- Integrate Machine Learning into a real-world web application.

---

# 🔮 Future Enhancements

- Hybrid recommendation systems.
- Advanced user preference learning.
- Improved recommendation personalization.
- Enhanced movie similarity and ranking algorithms.
- Advanced NLP and Deep Learning integration.

---

# 👨‍💻 Developer

**ELLURU RAJESH**

Machine Learning | Data Science | Full Stack Development

[![GitHub](https://img.shields.io/badge/GitHub-rajeshlru-black?style=for-the-badge&logo=github)](https://github.com/rajeshlru)

---

<p align="center">

**🎬 CINE-DNA**

*Every Movie Has a DNA. Discover Yours.*

⭐ If you like this project, consider giving it a star!

</p>
