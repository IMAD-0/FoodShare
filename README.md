# 🥗 FoodShare - Full-Stack Food Surplus Sharing Platform

A scalable web application designed to combat food waste by connecting individuals and businesses with surplus food to local beneficiaries. Don't trash it, share it!

---

## Key Features

- **Real-Time Reservations:** End-to-end lifecycle management of food surplus. Track items seamlessly from `Draft` ➡️ `Available` ➡️ `Reserved` ➡️ `Picked Up`.
-  **AI Assistant:** Leverages Google Gemini API to provide users with creative recipes based on their leftover ingredients and smart shelf-life estimation.
- **Automated Trust Score:** An algorithmic trust engine that rewards successful exchanges and penalizes cancellations or no-shows, fostering a reliable community.
-  **Moderation & Reporting:** Built-in reporting system for quality issues or inappropriate behavior, complete with an admin dashboard for oversight.
- **Interactive UI:** Custom-built category selectors, responsive dynamic forms, and seamless image uploads for an intuitive user experience.

---

## Tech Stack

**Frontend:**
![React](https://img.shields.io/badge/React-20232A?style=flat&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=flat&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=flat&logo=tailwindcss&logoColor=white)
![Headless UI](https://img.shields.io/badge/Headless_UI-66E3FF?style=flat&logo=headlessui&logoColor=black)
![Lucide Icons](https://img.shields.io/badge/Lucide_Icons-F56565?style=flat&logo=lucide&logoColor=white)

**Backend:**
![Java](https://img.shields.io/badge/Java-ED8B00?style=flat&logo=openjdk&logoColor=white)
![Spring Boot](https://img.shields.io/badge/Spring_Boot-6DB33F?style=flat&logo=springboot&logoColor=white)
![Spring Data JPA](https://img.shields.io/badge/Spring_Data_JPA-6DB33F?style=flat&logo=spring&logoColor=white)
![Spring Security](https://img.shields.io/badge/Spring_Security-6DB33F?style=flat&logo=springsecurity&logoColor=white)
![Flyway](https://img.shields.io/badge/Flyway-CC0200?style=flat&logo=flyway&logoColor=white)

**Database & AI:**
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=flat&logo=postgresql&logoColor=white)
![Google Gemini](https://img.shields.io/badge/Google_Gemini-4285F4?style=flat&logo=googlegemini&logoColor=white)

---

## Getting Started

Follow these instructions to set up the project locally.
### Prerequisites

- **Java JDK** (v17)
- **Node.js** (v18 or higher) & npm
- **PostgreSQL** (Running locally or via Docker)
-  **Google Gemini API Key**

### 1. Clone the Repository

```bash
git clone https://github.com/IMAD-0/FoodShare.git
cd FoodShare
```

### 2. Backend Setup (`/backend`)

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Set up your environment variables. **Do not hardcode secrets!** Rename `application-example.yml` to `application.yml` (or use environment variables) and fill in your details:
   ```yaml
   # src/main/resources/application.yml
   spring:
     datasource:
       url: jdbc:postgresql://localhost:5432/foodshare_db
       username: your_db_username
       password: your_db_password
     
   gemini:
     api:
       key: ${GEMINI_API_KEY} # Use environment variables for security
   ```
3. Run the Spring Boot application. Flyway will automatically create the database schema:
   ```bash
   ./mvnw spring-boot:run
   ```

### 3. Frontend Setup (`/frontend`)

1. Install the dependencies:
   ```bash
   npm install
   ```
2. Start the development server:
   ```bash
   npm run dev
   ```

