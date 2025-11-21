import React, { useState } from 'react';
import type { CategoryRule } from '../types';
import { DEFAULT_CATEGORY_RULES } from '../utils/processor';

interface CategoryRulesManagerProps {
    rules: CategoryRule[];
    onUpdateRules: (newRules: CategoryRule[]) => void;
    onClose: () => void;
}

export const CategoryRulesManager: React.FC<CategoryRulesManagerProps> = ({ rules, onUpdateRules, onClose }) => {
    const [newCategory, setNewCategory] = useState('');
    const [newKeywords, setNewKeywords] = useState('');


    const handleAddRule = () => {
        if (!newCategory.trim()) return;

        const keywords = newKeywords.split(',').map(k => k.trim().toLowerCase()).filter(k => k);

        const newRule: CategoryRule = {
            id: Date.now().toString(),
            category: newCategory.trim(),
            keywords
        };

        onUpdateRules([...rules, newRule]);
        setNewCategory('');
        setNewKeywords('');
    };

    const handleDeleteRule = (id: string) => {
        onUpdateRules(rules.filter(r => r.id !== id));
    };

    const handleUpdateKeywords = (id: string, keywordsStr: string) => {
        const keywords = keywordsStr.split(',').map(k => k.trim().toLowerCase()).filter(k => k);
        onUpdateRules(rules.map(r => r.id === id ? { ...r, keywords } : r));
    };

    const handleReset = () => {
        if (window.confirm('Sind Sie sicher, dass Sie alle Regeln auf die Standardwerte zurücksetzen möchten? Dies kann nicht rückgängig gemacht werden.')) {
            onUpdateRules(DEFAULT_CATEGORY_RULES);
        }
    };

    return (
        <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0,0,0,0.5)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: 1000
        }}>
            <div className="card" style={{
                width: '600px',
                maxHeight: '80vh',
                display: 'flex',
                flexDirection: 'column',
                backgroundColor: 'var(--color-bg-secondary)',
                color: 'var(--color-text-primary)'
            }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--spacing-md)' }}>
                    <h2 style={{ margin: 0 }}>Kategorien verwalten</h2>
                    <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'var(--color-text-secondary)', cursor: 'pointer', fontSize: '1.5rem' }}>&times;</button>
                </div>

                <div style={{ overflowY: 'auto', flex: 1, paddingRight: 'var(--spacing-sm)' }}>
                    {/* Add New Rule */}
                    <div style={{
                        backgroundColor: 'var(--color-bg-primary)',
                        padding: 'var(--spacing-md)',
                        borderRadius: 'var(--radius-md)',
                        marginBottom: 'var(--spacing-lg)'
                    }}>
                        <h3 style={{ marginTop: 0, fontSize: '1rem' }}>Neue Kategorie hinzufügen</h3>
                        <div style={{ display: 'flex', gap: 'var(--spacing-sm)', marginBottom: 'var(--spacing-sm)' }}>
                            <input
                                type="text"
                                placeholder="Kategoriename"
                                value={newCategory}
                                onChange={e => setNewCategory(e.target.value)}
                                style={{
                                    flex: 1,
                                    padding: 'var(--spacing-sm)',
                                    borderRadius: 'var(--radius-sm)',
                                    border: '1px solid var(--color-border)',
                                    backgroundColor: 'var(--color-bg-card)',
                                    color: 'var(--color-text-primary)'
                                }}
                            />
                        </div>
                        <div style={{ display: 'flex', gap: 'var(--spacing-sm)' }}>
                            <input
                                type="text"
                                placeholder="Schlüsselwörter (kommagetrennt)"
                                value={newKeywords}
                                onChange={e => setNewKeywords(e.target.value)}
                                style={{
                                    flex: 1,
                                    padding: 'var(--spacing-sm)',
                                    borderRadius: 'var(--radius-sm)',
                                    border: '1px solid var(--color-border)',
                                    backgroundColor: 'var(--color-bg-card)',
                                    color: 'var(--color-text-primary)'
                                }}
                            />
                            <button
                                onClick={handleAddRule}
                                className="btn btn-primary"
                                disabled={!newCategory.trim()}
                            >
                                Hinzufügen
                            </button>
                        </div>
                    </div>

                    {/* Existing Rules */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-md)' }}>
                        {rules.map(rule => (
                            <div key={rule.id} style={{
                                border: '1px solid var(--color-border)',
                                borderRadius: 'var(--radius-md)',
                                padding: 'var(--spacing-md)'
                            }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--spacing-xs)' }}>
                                    <strong style={{ color: 'var(--color-text-accent)' }}>{rule.category}</strong>
                                    <button
                                        onClick={() => handleDeleteRule(rule.id)}
                                        style={{ color: 'var(--color-danger)', background: 'none', border: 'none', cursor: 'pointer' }}
                                    >
                                        Löschen
                                    </button>
                                </div>
                                <div>
                                    <label style={{ fontSize: '0.8rem', color: 'var(--color-text-secondary)', display: 'block', marginBottom: '4px' }}>Schlüsselwörter:</label>
                                    <input
                                        type="text"
                                        value={rule.keywords.join(', ')}
                                        onChange={e => handleUpdateKeywords(rule.id, e.target.value)}
                                        style={{
                                            width: '100%',
                                            padding: 'var(--spacing-xs)',
                                            borderRadius: 'var(--radius-sm)',
                                            border: '1px solid var(--color-border)',
                                            backgroundColor: 'var(--color-bg-primary)',
                                            color: 'var(--color-text-primary)',
                                            fontSize: '0.9rem'
                                        }}
                                    />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                <div style={{ marginTop: 'var(--spacing-lg)', paddingTop: 'var(--spacing-md)', borderTop: '1px solid var(--color-border)', display: 'flex', justifyContent: 'space-between' }}>
                    <button
                        onClick={handleReset}
                        className="btn"
                        style={{ color: 'var(--color-danger)', border: '1px solid var(--color-danger)', backgroundColor: 'transparent' }}
                    >
                        Standard wiederherstellen
                    </button>
                    <button onClick={onClose} className="btn" style={{ backgroundColor: 'var(--color-bg-primary)', color: 'var(--color-text-primary)' }}>
                        Fertig
                    </button>
                </div>
            </div>
        </div>
    );
};
