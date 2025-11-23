'use client'

import { useState, useEffect } from 'react'
import { IDKitWidget, VerificationLevel } from '@worldcoin/idkit'
import { keccak256 } from 'viem'
import { stringToBytes } from 'viem/utils'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080'
// Read env var - trim any whitespace that might cause issues
const WORLDCOIN_APP_ID = (process.env.NEXT_PUBLIC_WORLDCOIN_APP_ID || 'app_staging_...').trim()

// TODO: Post-hackathon - World Chain testnet receipt contract
// const RECEIPT_CONTRACT = process.env.NEXT_PUBLIC_RECEIPT_CONTRACT || '0x0000000000000000000000000000000000000000'

// Compute fieldHash from raw value
const computeFieldHash = (value: string, fieldType: string): string => {
  if (!value.trim()) return ''
  
  // Normalize: trim and lowercase
  const normalized = value.trim().toLowerCase()
  
  // Compute valueHash = keccak256(normalized)
  const valueHash = keccak256(stringToBytes(normalized))
  
  // Compute fieldHash = keccak256("VerifyENS:" + field + ":" + valueHash)
  const fieldHashInput = `VerifyENS:${fieldType}:${valueHash}`
  return keccak256(stringToBytes(fieldHashInput))
}

export default function MiniAppPage() {
  const [subjectEns, setSubjectEns] = useState('')
  const [field, setField] = useState('full_name')
  const [rawValue, setRawValue] = useState('')
  const [fieldHash, setFieldHash] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [mounted, setMounted] = useState(false)
  
  useEffect(() => {
    setMounted(true)
  }, [])
    
  // Compute if we should show the widget - only after mount to avoid hydration mismatch
  const shouldShowWidget = mounted && WORLDCOIN_APP_ID && WORLDCOIN_APP_ID !== 'app_staging_...'

  // Update fieldHash when rawValue or field changes
  const handleValueChange = (value: string) => {
    setRawValue(value)
    const hash = computeFieldHash(value, field)
    setFieldHash(hash)
  }

  const handleFieldChange = (newField: string) => {
    setField(newField)
    const hash = computeFieldHash(rawValue, newField)
    setFieldHash(hash)
  }

  // Ensure hash is computed whenever rawValue or field changes
  useEffect(() => {
    if (rawValue.trim()) {
      const hash = computeFieldHash(rawValue, field)
      setFieldHash(hash)
    } else {
      setFieldHash('')
    }
  }, [rawValue, field])

  const handleWorldVerify = async (proof: any) => {
    if (!subjectEns || !fieldHash) {
      setError('Please fill in all fields first')
      return
    }

    setLoading(true)
    setError('')
    
    // Debug: Log the entire proof object structure
    console.log('World ID proof received - full object:', proof);
    console.log('Proof keys:', Object.keys(proof));
    console.log('proof.proof type:', typeof proof.proof, 'isArray:', Array.isArray(proof.proof));
    if (Array.isArray(proof.proof)) {
      console.log('proof.proof array length:', proof.proof.length);
    } else {
      console.log('proof.proof string length:', proof.proof?.length, 'first 100 chars:', proof.proof?.substring(0, 100));
    }
    
    try {
      // First, verify with backend
      const response = await fetch(`${API_URL}/verify/world`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          verifiedEns: subjectEns,
          field,
          fieldHash,
          worldProof: {
            merkleRoot: proof.merkle_root,
            nullifierHash: proof.nullifier_hash,
            proof: proof.proof, // This should be an array from World ID widget
            signal: proof.signal || `${subjectEns}:${fieldHash}`,
          },
        }),
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || 'Verification failed')
      }

      // TODO: Post-hackathon - Add on-chain receipt on World Chain testnet
      // if (typeof window !== 'undefined' && window.ethereum && RECEIPT_CONTRACT !== '0x0000000000000000000000000000000000000000') {
      //   // Create on-chain receipt logic here
      // }
      
      setSuccess('Successfully verified with World ID!')

      setSubjectEns('')
      setRawValue('')
      setFieldHash('')
    } catch (err: any) {
      setError(err.message || 'Failed to verify with World ID')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-amber-50 to-orange-50 p-4">
      <div className="max-w-md mx-auto bg-white rounded-lg shadow-lg p-6">
        <div className="text-center mb-6">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Verify ENS Fields
          </h1>
          <p className="text-sm text-gray-600">
            Use your World ID to verify ENS owner fields
          </p>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1 text-gray-900">
              ENS Name to Verify *
            </label>
            <input
              type="text"
              value={subjectEns}
              onChange={(e) => setSubjectEns(e.target.value)}
              placeholder="example.eth"
              className="w-full px-4 py-2 border border-gray-300 rounded bg-white text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-amber-500"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1 text-gray-900">
              Field to Verify *
            </label>
            <select
              value={field}
              onChange={(e) => handleFieldChange(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              <option value="full_name">Full Name</option>
              <option value="dob">Date of Birth</option>
              <option value="passport_id">Passport/ID Number</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1 text-gray-900">
              Field Value *
            </label>
            <input
              type="text"
              value={rawValue}
              onChange={(e) => handleValueChange(e.target.value)}
              placeholder="Enter the field value"
              className="w-full px-4 py-2 border border-gray-300 rounded bg-white text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-amber-500"
              required
            />
            <p className="text-xs text-gray-500 mt-1">
              This will be hashed and verified
            </p>
          </div>

          {fieldHash && (
            <div className="p-3 bg-gray-50 rounded border border-gray-200">
              <p className="text-xs text-gray-600 mb-1">Computed Field Hash:</p>
              <p className="text-xs font-mono text-gray-900 break-all">{fieldHash}</p>
            </div>
          )}

          {error && (
            <div className="p-4 bg-red-100 text-red-700 rounded text-sm">
              {error}
            </div>
          )}

          {success && (
            <div className="p-4 bg-green-100 text-green-700 rounded text-sm">
              {success}
            </div>
          )}

          {!mounted ? (
            <div className="p-4 bg-gray-100 text-gray-600 rounded text-sm">
              Loading...
            </div>
          ) : shouldShowWidget ? (
            <IDKitWidget
              app_id={WORLDCOIN_APP_ID as `app_${string}`}
              action="verify-ens"
              signal={fieldHash ? `${subjectEns}:${fieldHash}` : ''}
              verification_level={VerificationLevel.Orb}
              onSuccess={handleWorldVerify}
            >
              {({ open }) => (
                <button
                  onClick={open}
                  disabled={loading || !subjectEns || !fieldHash}
                  className="w-full px-4 py-3 bg-amber-600 text-white rounded-lg hover:bg-amber-700 disabled:opacity-50 disabled:cursor-not-allowed font-semibold text-lg shadow-md"
                >
                  {loading ? 'Verifying...' : 'Verify with World ID'}
                </button>
              )}
            </IDKitWidget>
          ) : (
            <div className="p-4 bg-yellow-100 text-yellow-800 rounded text-sm">
              Worldcoin App ID not configured. Add NEXT_PUBLIC_WORLDCOIN_APP_ID to your .env file.
            </div>
          )}

          <div className="pt-4 border-t border-gray-200">
            <p className="text-xs text-gray-500 text-center">
              View all verifications at{' '}
              <a 
                href={process.env.NEXT_PUBLIC_MAIN_APP_URL || 'http://localhost:3000'} 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-amber-600 hover:underline"
              >
                main website
              </a>
            </p>
          </div>
        </div>
      </div>
    </main>
  )
}

