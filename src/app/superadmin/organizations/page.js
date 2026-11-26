'use client';

import { useState } from 'react';
import { useAdmin } from '../SuperAdminShell';
import { Building2, Plus, Users, FolderKanban, Calendar, ArrowUpRight, CheckCircle, AlertCircle } from 'lucide-react';
import { apiClient } from '@/lib/apiClient';
import { useQuery } from '@tanstack/react-query';

export default function OrganizationsPage() {
  const { adminData, fetchAdminData } = useAdmin();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newOrgName, setNewOrgName] = useState('');
  const [newOrgSlug, setNewOrgSlug] = useState('');
  const [creating, setCreating] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Fetch detailed organization list
  const {
    data: orgsData,
    isLoading: loadingOrgs,
    refetch: refetchOrgs
  } = useQuery({
    queryKey: ['superOrgs'],
    queryFn: async () => {
      const res = await apiClient.getSuperOrganizations();
      return res.success ? res.organizations : [];
    },
    staleTime: 60 * 1000
  });

  const organizations = orgsData || adminData?.organizations || [];

  const handleCreateOrg = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setCreating(true);

    try {
      const slug = newOrgSlug.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
      const res = await apiClient.createSuperOrganization({
        name: newOrgName.trim(),
        slug
      });

      if (res.success) {
        setSuccessMsg(`Organization "${newOrgName}" created successfully!`);
        setNewOrgName('');
        setNewOrgSlug('');
        setShowCreateModal(false);
        refetchOrgs();
        fetchAdminData();
      } else {
        setErrorMsg(res.error || 'Failed to create organization.');
      }
    } catch (err) {
      setErrorMsg(err.message || 'An error occurred while creating organization.');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header and Add Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Building2 className="w-4 h-4 text-orange-400" />
            <span>Multi-Tenant Organizations Directory</span>
          </h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            Manage global workspace organizations, dynamic metadata configurations, and tenant workspaces.
          </p>
        </div>

        <button
          onClick={() => setShowCreateModal(true)}
          className="bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition shadow-lg shadow-orange-600/20 flex items-center justify-center gap-1.5 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Organization</span>
        </button>
      </div>

      {/* Feedback Messages */}
      {successMsg && (
        <div className="p-3 bg-emerald-950/20 border border-emerald-900/40 rounded-xl text-emerald-400 text-xs flex items-center gap-2">
          <CheckCircle className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="p-3 bg-rose-950/20 border border-rose-900/40 rounded-xl text-rose-400 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Organizations Grid Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {organizations.length === 0 ? (
          <div className="col-span-full py-12 text-center text-zinc-500 text-xs bg-zinc-950 border border-zinc-800/80 rounded-2xl">
            No organizations registered yet.
          </div>
        ) : (
          organizations.map((org) => {
            const orgUsers = (adminData?.users || []).filter(
              (u) => u.organization === org.slug || u.organization === org.id || u.organization_id === org.id
            );

            return (
              <div
                key={org.id || org.slug}
                className="bg-zinc-950 border border-zinc-800/80 rounded-2xl p-5 shadow-xl space-y-4 hover:border-zinc-700 transition"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-white">{org.name}</h3>
                    <span className="text-[10px] font-mono text-orange-400 font-semibold mt-0.5 block">
                      /{org.slug}
                    </span>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-400">
                    Tenant
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-zinc-900 text-xs">
                  <div className="bg-black/60 p-2.5 rounded-xl border border-zinc-900">
                    <span className="text-[10px] text-zinc-500 uppercase font-bold flex items-center gap-1">
                      <Users className="w-3 h-3 text-orange-400" /> Users
                    </span>
                    <span className="font-bold text-white text-sm mt-0.5 block">
                      {orgUsers.length}
                    </span>
                  </div>
                  <div className="bg-black/60 p-2.5 rounded-xl border border-zinc-900">
                    <span className="text-[10px] text-zinc-500 uppercase font-bold flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-cyan-400" /> Created
                    </span>
                    <span className="font-mono text-zinc-300 text-[11px] mt-1 block truncate">
                      {org.created_at ? new Date(org.created_at).toLocaleDateString() : 'Active'}
                    </span>
                  </div>
                </div>

                <div className="pt-2 border-t border-zinc-900 flex justify-between items-center text-[11px]">
                  <span className="text-zinc-500 font-mono text-[10px] truncate max-w-[150px]">
                    ID: {org.id}
                  </span>
                  <span className="text-emerald-400 font-semibold flex items-center gap-1 text-[10px]">
                    ● Active Status
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Create Organization Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Building2 className="w-4 h-4 text-orange-400" />
                <span>Create New Organization</span>
              </h3>
              <button
                onClick={() => setShowCreateModal(false)}
                className="text-zinc-500 hover:text-zinc-300 text-sm"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateOrg} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Organization Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Acme Global Industries"
                  value={newOrgName}
                  onChange={(e) => {
                    setNewOrgName(e.target.value);
                    if (!newOrgSlug) {
                      setNewOrgSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''));
                    }
                  }}
                  className="w-full bg-black border border-zinc-800 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-zinc-700 focus:outline-none focus:border-orange-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  URL Vanity Slug
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-600 font-mono text-xs">/</span>
                  <input
                    type="text"
                    placeholder="acme-global"
                    value={newOrgSlug}
                    onChange={(e) => setNewOrgSlug(e.target.value)}
                    className="w-full bg-black border border-zinc-800 rounded-xl pl-6 pr-3.5 py-2.5 text-xs text-white placeholder-zinc-700 focus:outline-none focus:border-orange-500 font-mono"
                    required
                  />
                </div>
                <p className="text-[10px] text-zinc-500 mt-1">
                  Will be used in routes: /{newOrgSlug || 'slug'}/[userId]
                </p>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-zinc-800">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-zinc-400 hover:text-white bg-zinc-900 border border-zinc-800 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs px-5 py-2 rounded-xl transition shadow-lg shadow-orange-600/20 disabled:opacity-50"
                >
                  {creating ? 'Creating...' : 'Create Organization'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
