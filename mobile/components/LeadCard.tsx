/**
 * components/LeadCard.tsx
 * Presentational component for a single lead entry.
 */
import React from 'react';
import {View, Text, StyleSheet} from 'react-native';
import {LeadData} from '../services/socket';

interface LeadCardProps {
  lead: LeadData;
  index: number;
}

const LeadCard: React.FC<LeadCardProps> = ({lead, index}) => {
  const name =
    lead.full_name || lead.name || lead['full name'] || 'Unknown Name';
  const email = lead.email || lead['email address'] || '—';
  const phone =
    lead.phone_number || lead['phone number'] || lead.phone || '—';

  return (
    <View style={styles.card}>
      <View style={styles.badgeRow}>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>#{index + 1}</Text>
        </View>
        <Text style={styles.newTag}>NEW LEAD</Text>
      </View>
      <Text style={styles.name}>{name}</Text>
      <View style={styles.detailRow}>
        <Text style={styles.icon}>✉</Text>
        <Text style={styles.detail}>{email}</Text>
      </View>
      <View style={styles.detailRow}>
        <Text style={styles.icon}>📞</Text>
        <Text style={styles.detail}>{phone}</Text>
      </View>
      {lead.leadgen_id ? (
        <Text style={styles.meta}>ID: {lead.leadgen_id}</Text>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#1E2235',
    borderRadius: 12,
    padding: 16,
    marginHorizontal: 16,
    marginVertical: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#4F8EF7',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  badge: {
    backgroundColor: '#4F8EF7',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  badgeText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '700',
  },
  newTag: {
    fontSize: 10,
    fontWeight: '800',
    color: '#22C55E',
    letterSpacing: 1,
  },
  name: {
    fontSize: 17,
    fontWeight: '700',
    color: '#F1F5F9',
    marginBottom: 8,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
    gap: 8,
  },
  icon: {
    fontSize: 14,
    width: 20,
  },
  detail: {
    fontSize: 14,
    color: '#94A3B8',
    flexShrink: 1,
  },
  meta: {
    marginTop: 8,
    fontSize: 10,
    color: '#475569',
  },
});

export default LeadCard;
