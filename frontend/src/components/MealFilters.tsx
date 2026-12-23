import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { userService } from '../services/user.service';
import { colors } from '../utils/theme';

export interface MealFilters {
  maxDistance?: number;
  date?: string;
  hour?: string;
  cuisine?: string;
  portions?: number;
  // Filtres avancés (premium)
  minRating?: number;
  preparationDate?: string;
  // Tri
  sortBy?: 'distance' | 'date' | 'rating' | 'expiration';
  sortOrder?: 'asc' | 'desc';
}

interface MealFiltersProps {
  filters: MealFilters;
  onFiltersChange: (filters: MealFilters) => void;
}

export default function MealFiltersComponent({ filters, onFiltersChange }: MealFiltersProps) {
  const [localFilters, setLocalFilters] = useState<MealFilters>(filters);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [userLoaded, setUserLoaded] = useState(false);

  useEffect(() => {
    // Charger les infos utilisateur pour vérifier si premium
    userService
      .getMe()
      .then((response: any) => {
        if (response.success && response.data) {
          setUser(response.data);
        }
        setUserLoaded(true);
      })
      .catch(() => {
        setUserLoaded(true);
      });
  }, []);

  useEffect(() => {
    setLocalFilters(filters);
  }, [filters]);

  const handleFilterChange = (key: keyof MealFilters, value: any) => {
    const newFilters = { ...localFilters, [key]: value || undefined };
    setLocalFilters(newFilters);
    onFiltersChange(newFilters);
  };

  const handleReset = () => {
    const resetFilters: MealFilters = {};
    setLocalFilters(resetFilters);
    onFiltersChange(resetFilters);
  };

  // Source de vérité : les droits calculés par le backend (access.service.ts).
  // Repli sur subscriptionType pour les sessions antérieures à l'offre de lancement.
  const isUserPremium = user
    ? user.entitlements?.isPremium ?? (!!user.subscriptionType && user.subscriptionType !== 'FREE')
    : false;

  return (
    <div style={{ padding: '1.5rem', backgroundColor: '#f5f5f5', borderRadius: '8px', marginBottom: '2rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h3 style={{ margin: 0 }}>Filtres de recherche</h3>
        <button
          onClick={handleReset}
          style={{
            padding: '0.5rem 1rem',
            backgroundColor: '#6c757d',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
            fontSize: '14px',
          }}
        >
          Réinitialiser
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
        {/* Distance maximale */}
        <div>
          <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '14px', fontWeight: 'bold' }}>
            Distance max (km)
          </label>
          <input
            type="number"
            min="0"
            max="50"
            value={localFilters.maxDistance || ''}
            onChange={(e) => handleFilterChange('maxDistance', e.target.value ? Number(e.target.value) : undefined)}
            style={{ width: '100%', padding: '0.5rem', border: '1px solid #ddd', borderRadius: '4px' }}
            placeholder="50"
          />
        </div>

        {/* Date */}
        <div>
          <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '14px', fontWeight: 'bold' }}>
            Date
          </label>
          <input
            type="date"
            value={localFilters.date || ''}
            onChange={(e) => handleFilterChange('date', e.target.value || undefined)}
            style={{ width: '100%', padding: '0.5rem', border: '1px solid #ddd', borderRadius: '4px' }}
          />
        </div>

        {/* Heure */}
        <div>
          <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '14px', fontWeight: 'bold' }}>
            Heure
          </label>
          <input
            type="time"
            value={localFilters.hour || ''}
            onChange={(e) => handleFilterChange('hour', e.target.value || undefined)}
            style={{ width: '100%', padding: '0.5rem', border: '1px solid #ddd', borderRadius: '4px' }}
          />
        </div>

        {/* Cuisine */}
        <div>
          <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '14px', fontWeight: 'bold' }}>
            Style culinaire
          </label>
          <select
            value={localFilters.cuisine || ''}
            onChange={(e) => handleFilterChange('cuisine', e.target.value || undefined)}
            style={{ width: '100%', padding: '0.5rem', border: '1px solid #ddd', borderRadius: '4px', backgroundColor: '#fff', fontSize: '14px', color: '#333' }}
          >
            <option value="">Tous</option>
            <option value="française">Française</option>
            <option value="italienne">Italienne</option>
            <option value="asiatique">Asiatique</option>
            <option value="africaine">Africaine</option>
          </select>
        </div>

        {/* Parts */}
        <div>
          <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '14px', fontWeight: 'bold' }}>
            Nombre de parts
          </label>
          <input
            type="number"
            min="1"
            value={localFilters.portions || ''}
            onChange={(e) => handleFilterChange('portions', e.target.value ? Number(e.target.value) : undefined)}
            style={{ width: '100%', padding: '0.5rem', border: '1px solid #ddd', borderRadius: '4px' }}
            placeholder="1"
          />
        </div>

        {/* Tri */}
        <div>
          <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '14px', fontWeight: 'bold' }}>
            Trier par
          </label>
          <select
            value={localFilters.sortBy || 'distance'}
            onChange={(e) => handleFilterChange('sortBy', e.target.value as any)}
            style={{ width: '100%', padding: '0.5rem', border: '1px solid #ddd', borderRadius: '4px' }}
          >
            <option value="distance">Distance</option>
            <option value="date">Date</option>
            <option value="rating">Note</option>
            <option value="expiration">Expiration</option>
          </select>
        </div>

        {/* Ordre de tri */}
        <div>
          <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '14px', fontWeight: 'bold' }}>
            Ordre
          </label>
          <select
            value={localFilters.sortOrder || 'asc'}
            onChange={(e) => handleFilterChange('sortOrder', e.target.value as any)}
            style={{ width: '100%', padding: '0.5rem', border: '1px solid #ddd', borderRadius: '4px' }}
          >
            <option value="asc">Croissant</option>
            <option value="desc">Décroissant</option>
          </select>
        </div>
      </div>

      {/* Filtres avancés (premium) */}
      {userLoaded && isUserPremium && (
        <div style={{ marginTop: '1.5rem' }}>
          <button
            onClick={() => setShowAdvanced(!showAdvanced)}
            style={{
              padding: '0.5rem 1rem',
              backgroundColor: colors.primary,
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              fontSize: '14px',
            }}
          >
            {showAdvanced ? 'Masquer' : 'Afficher'} les filtres avancés (Premium)
          </button>

          {showAdvanced && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginTop: '1rem' }}>
              {/* Note minimale */}
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '14px', fontWeight: 'bold' }}>
                  Note minimale
                </label>
                <input
                  type="number"
                  min="0"
                  max="5"
                  step="0.1"
                  value={localFilters.minRating || ''}
                  onChange={(e) => handleFilterChange('minRating', e.target.value ? Number(e.target.value) : undefined)}
                  style={{ width: '100%', padding: '0.5rem', border: '1px solid #ddd', borderRadius: '4px' }}
                  placeholder="0"
                />
              </div>

              {/* Date de préparation */}
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '14px', fontWeight: 'bold' }}>
                  Date de préparation
                </label>
                <input
                  type="date"
                  value={localFilters.preparationDate || ''}
                  onChange={(e) => handleFilterChange('preparationDate', e.target.value || undefined)}
                  style={{ width: '100%', padding: '0.5rem', border: '1px solid #ddd', borderRadius: '4px' }}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {userLoaded && !isUserPremium && (
        <Link
          to="/subscriptions/plans"
          style={{
            textDecoration: 'none',
            display: 'block',
            marginTop: '1rem',
            padding: '1rem',
            backgroundColor: '#fff3cd',
            border: '1px solid #ffc107',
            borderRadius: '4px',
            cursor: 'pointer',
            transition: 'all 0.2s',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = '#ffeeba';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = '#fff3cd';
          }}
        >
          <p style={{ margin: 0, fontSize: '14px', color: '#856404' }}>
            💎 Passez à <strong>Premium</strong> pour accéder aux filtres avancés (note minimale, date de préparation)
          </p>
        </Link>
      )}
    </div>
  );
}
