import React, { useState, useMemo } from 'react';
import type { Transaction } from '../types';
import { processMembers } from '../utils/memberParser';

interface MembersListProps {
    transactions: Transaction[];
}

export const MembersList: React.FC<MembersListProps> = ({ transactions }) => {
    const [filter, setFilter] = useState<'all' | 'members' | 'companies'>('all');
    const [searchTerm, setSearchTerm] = useState('');
    const [expandedMembers, setExpandedMembers] = useState<Set<string>>(new Set());

    const members = useMemo(() => processMembers(transactions), [transactions]);

    const filteredMembers = members.filter(member => {
        const matchesFilter =
            filter === 'all' ? true :
                filter === 'companies' ? member.isCompany :
                    !member.isCompany;

        const matchesSearch = member.name.toLowerCase().includes(searchTerm.toLowerCase());

        return matchesFilter && matchesSearch;
    });

    const toggleExpand = (memberName: string) => {
        const newExpanded = new Set(expandedMembers);
        if (newExpanded.has(memberName)) {
            newExpanded.delete(memberName);
        } else {
            newExpanded.add(memberName);
        }
        setExpandedMembers(newExpanded);
    };

    return (
        <div className="card" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
            <div className="print-block" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--spacing-md)' }}>
                <h3>Membership Payments</h3>
                <div className="no-export" style={{ display: 'flex', gap: 'var(--spacing-sm)' }}>
                    <select
                        value={filter}
                        onChange={(e) => setFilter(e.target.value as any)}
                        style={{
                            padding: 'var(--spacing-xs) var(--spacing-sm)',
                            borderRadius: 'var(--radius-sm)',
                            backgroundColor: 'var(--color-bg-primary)',
                            color: 'var(--color-text-primary)',
                            border: '1px solid var(--color-border)'
                        }}
                    >
                        <option value="all">Alle</option>
                        <option value="members">Nur Mitglieder</option>
                        <option value="companies">Nur Firmen</option>
                    </select>
                </div>
            </div>

            <input
                type="text"
                placeholder="Mitglieder suchen..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="no-export"
                style={{
                    width: '100%',
                    padding: 'var(--spacing-sm)',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: 'var(--color-bg-primary)',
                    color: 'var(--color-text-primary)',
                    border: '1px solid var(--color-border)',
                    marginBottom: 'var(--spacing-md)',
                    boxSizing: 'border-box'
                }}
            />

            <div className="members-scroll-container" style={{ flex: 1, overflowY: 'auto', minHeight: '300px' }}>
                <MembersTable
                    members={filteredMembers}
                    expandedMembers={expandedMembers}
                    toggleExpand={toggleExpand}
                />
            </div>
            <style>{`
        body.printing-pdf .member-details {
          display: table-row !important;
        }
        body.printing-pdf .no-export {
          display: none !important;
        }
        body.printing-pdf .members-scroll-container {
          overflow: visible !important;
          height: auto !important;
          max-height: none !important;
        }
        body.printing-pdf .card {
          height: auto !important;
          overflow: visible !important;
        }
      `}</style>
        </div>
    );
};

interface MembersTableProps {
    members: any[];
    expandedMembers: Set<string>;
    toggleExpand: (name: string) => void;
}

export const MembersTable: React.FC<MembersTableProps> = ({ members, expandedMembers, toggleExpand }) => {
    return (
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--font-size-sm)' }}>
            <thead className="print-block">
                <tr style={{ borderBottom: '1px solid var(--color-border)', textAlign: 'left', color: 'var(--color-text-secondary)' }}>
                    <th style={{ padding: 'var(--spacing-sm)', width: '40%' }}>Name</th>
                    <th style={{ padding: 'var(--spacing-sm)', textAlign: 'right', width: '30%' }}>Betrag</th>
                    <th style={{ padding: 'var(--spacing-sm)', textAlign: 'right', width: '30%' }}>Datum</th>
                </tr>
            </thead>
            <tbody className="print-block">
                {members.length === 0 && (
                    <tr>
                        <td colSpan={3} style={{ padding: 'var(--spacing-lg)', textAlign: 'center', color: 'var(--color-text-secondary)' }}>
                            Keine Mitglieder gefunden.
                        </td>
                    </tr>
                )}
            </tbody>
            {members.map((member, index) => (
                <tbody key={index} className="member-group print-block" style={{ borderBottom: '1px solid var(--color-border)' }}>
                    <tr
                        onClick={() => toggleExpand(member.name)}
                        style={{
                            cursor: 'pointer',
                            backgroundColor: expandedMembers.has(member.name) ? 'var(--color-bg-primary)' : 'transparent'
                        }}
                    >
                        <td style={{ padding: 'var(--spacing-sm)' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-xs)' }}>
                                <span style={{ fontSize: '0.7rem', color: 'var(--color-text-secondary)' }}>
                                    {expandedMembers.has(member.name) ? '▼' : '▶'}
                                </span>
                                <div style={{ fontWeight: 500 }}>{member.name}</div>
                                {member.isCompany && (
                                    <span style={{
                                        fontSize: '0.7rem',
                                        backgroundColor: 'rgba(59, 130, 246, 0.2)',
                                        color: 'var(--color-info)',
                                        padding: '2px 6px',
                                        borderRadius: '4px',
                                        marginLeft: '0.5rem'
                                    }}>
                                        Firma
                                    </span>
                                )}
                            </div>
                        </td>
                        <td style={{ padding: 'var(--spacing-sm)', textAlign: 'right', color: 'var(--color-success)' }}>
                            {new Intl.NumberFormat('de-CH', { style: 'currency', currency: 'CHF' }).format(member.totalPaid)}
                        </td>
                        <td style={{ padding: 'var(--spacing-sm)', textAlign: 'right', color: 'var(--color-text-secondary)' }}>
                            {member.lastPaymentDate.toLocaleDateString()}
                        </td>
                    </tr>

                    {/* Detail Row - Visible if expanded OR if printing-pdf class is present on body */}
                    <tr className={`member-details ${expandedMembers.has(member.name) ? 'expanded' : ''}`} style={{
                        display: expandedMembers.has(member.name) ? 'table-row' : 'none',
                        backgroundColor: 'var(--color-bg-primary)'
                    }}>
                        <td colSpan={3} style={{ padding: '0 var(--spacing-sm) var(--spacing-sm) var(--spacing-sm)' }}>
                            <div style={{ paddingLeft: '1rem', borderLeft: '2px solid var(--color-border)' }}>
                                <table style={{ width: '100%', fontSize: '0.8rem' }}>
                                    <tbody>
                                        {member.transactions.map((tx: any, i: number) => (
                                            <tr key={i}>
                                                <td style={{ padding: '4px 0', color: 'var(--color-text-secondary)' }}>{tx.date.toLocaleDateString()}</td>
                                                <td style={{ padding: '4px 0' }}>{tx.text}</td>
                                                <td style={{ padding: '4px 0', textAlign: 'right' }}>{tx.amount.toFixed(2)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </td>
                    </tr>
                </tbody>
            ))}
        </table>
    );
};
