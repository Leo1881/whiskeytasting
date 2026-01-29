import { API_BASE_URL } from '../config/api';

class ApiService {
  async request(endpoint, options = {}) {
    const url = `${API_BASE_URL}${endpoint}`;
    const config = {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    };

    if (options.body) {
      config.body = JSON.stringify(options.body);
    }

    try {
      const response = await fetch(url, config);
      
      // Handle non-JSON responses or network errors
      if (!response.ok) {
        let errorMessage = `HTTP ${response.status}: ${response.statusText}`;
        try {
          const data = await response.json();
          errorMessage = data.error || errorMessage;
        } catch (e) {
          // Response is not JSON, use status text
        }
        throw new Error(errorMessage);
      }
      
      const data = await response.json();
      return data;
    } catch (error) {
      // Enhanced error logging
      if (error.message.includes('Failed to fetch') || error.message.includes('Network request failed')) {
        console.error('API Error: Cannot connect to backend server. Is it running?', url);
        throw new Error(`Cannot connect to backend at ${url}. Make sure the server is running.`);
      }
      
      // Try to get error details from response
      let errorMessage = error.message;
      try {
        const response = await fetch(url, config);
        if (!response.ok) {
          const errorData = await response.json();
          errorMessage = errorData.details || errorData.error || errorMessage;
        }
      } catch (e) {
        // Ignore - we already have the error
      }
      
      console.error('API Error:', errorMessage, 'URL:', url);
      throw new Error(errorMessage);
    }
  }

  // Tastings
  async getActiveSession() {
    return this.request('/tastings/active');
  }

  async createSession(createdBy, name) {
    return this.request('/tastings', {
      method: 'POST',
      body: { createdBy, name },
    });
  }

  async getSession(id) {
    return this.request(`/tastings/${id}`);
  }

  async updateSessionStatus(id, status) {
    return this.request(`/tastings/${id}/status`, {
      method: 'PATCH',
      body: { status },
    });
  }

  async getSessionHistory() {
    return this.request('/tastings');
  }

  // Whiskeys
  async createWhiskey(data) {
    return this.request('/whiskeys', {
      method: 'POST',
      body: data,
    });
  }

  async updateWhiskeyState(id, state) {
    return this.request(`/whiskeys/${id}/state`, {
      method: 'PATCH',
      body: { state },
    });
  }

  async getWhiskeyStats(id) {
    return this.request(`/whiskeys/${id}/stats`);
  }

  // Participants
  async joinSession(tastingSessionId, displayName) {
    return this.request('/participants', {
      method: 'POST',
      body: { tastingSessionId, displayName },
    });
  }

  async getParticipant(id) {
    return this.request(`/participants/${id}`);
  }

  // Ratings
  async submitRating(data) {
    return this.request('/ratings', {
      method: 'POST',
      body: data,
    });
  }

  async submitValueScore(ratingId, valueScore) {
    return this.request(`/ratings/${ratingId}/value`, {
      method: 'PATCH',
      body: { valueScore },
    });
  }

  async getRating(participantId, whiskeyId) {
    return this.request(`/ratings/participant/${participantId}/whiskey/${whiskeyId}`);
  }

  // Price Guesses
  async submitPriceGuess(data) {
    return this.request('/price-guesses', {
      method: 'POST',
      body: data,
    });
  }

  async getPriceGuess(participantId, whiskeyId) {
    return this.request(`/price-guesses/participant/${participantId}/whiskey/${whiskeyId}`);
  }
}

export default new ApiService();
