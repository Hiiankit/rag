import { useState, useEffect } from 'react'
import axios from 'axios'

interface HealthResponse {
  status: string
  timestamp: string
}

export function HealthCheck() {
  const [health, setHealth] = useState<HealthResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const checkHealth = async () => {
    setLoading(true)
    setError(null)
    
    try {
      const response = await axios.get<HealthResponse>('/api/health')
      setHealth(response.data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to check health')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    checkHealth()
  }, [])

  return (
    <div className="space-y-4">
      <button
        onClick={checkHealth}
        disabled={loading}
        className="w-full bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {loading ? 'Checking...' : 'Check Health'}
      </button>

      {health && (
        <div className="bg-green-50 border border-green-200 rounded-md p-4">
          <div className="flex items-center space-x-2 mb-2">
            <div className="w-2 h-2 bg-green-500 rounded-full"></div>
            <span className="text-green-800 font-medium">Backend is healthy</span>
          </div>
          <div className="text-sm text-green-700">
            <p>Status: {health.status}</p>
            <p>Last checked: {new Date(health.timestamp).toLocaleString()}</p>
          </div>
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-md p-4">
          <div className="flex items-center space-x-2 mb-2">
            <div className="w-2 h-2 bg-red-500 rounded-full"></div>
            <span className="text-red-800 font-medium">Backend is unreachable</span>
          </div>
          <div className="text-sm text-red-700">
            <p>Error: {error}</p>
          </div>
        </div>
      )}
    </div>
  )
}
