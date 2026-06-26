/**
 * screens/LiveLeadsScreen.tsx
 * Main screen showing real-time lead feed via Socket.IO.
 */
import React, {useState, useEffect, useCallback, useRef} from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  Animated,
} from 'react-native';
import {
  connectSocket,
  disconnectSocket,
  onNewLead,
  getSocket,
  LeadData,
} from '../services/socket';
import LeadCard from '../components/LeadCard';

type ConnectionStatus = 'connecting' | 'connected' | 'disconnected';

const LiveLeadsScreen: React.FC = () => {
  const [leads, setLeads] = useState<LeadData[]>([]);
  const [status, setStatus] = useState<ConnectionStatus>('connecting');
  const pulseAnim = useRef(new Animated.Value(1)).current;

  // Pulse animation for the status dot when connected
  useEffect(() => {
    if (status === 'connected') {
      const pulse = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.4,
            duration: 700,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 700,
            useNativeDriver: true,
          }),
        ]),
      );
      pulse.start();
      return () => pulse.stop();
    }
  }, [status, pulseAnim]);

  useEffect(() => {
    const socket = connectSocket();

    const updateStatus = () => {
      const s = getSocket();
      if (s?.connected) {
        setStatus('connected');
      } else {
        setStatus('disconnected');
      }
    };

    socket.on('connect', () => setStatus('connected'));
    socket.on('disconnect', () => setStatus('disconnected'));
    socket.on('connect_error', () => setStatus('disconnected'));

    updateStatus();

    // Subscribe to new leads — prepend so newest is at top
    const unsubscribe = onNewLead((lead: LeadData) => {
      setLeads(prev => [lead, ...prev]);
    });

    return () => {
      socket.off('connect');
      socket.off('disconnect');
      socket.off('connect_error');
      unsubscribe();
      disconnectSocket();
    };
  }, []);

  const statusConfig = {
    connecting: {
      label: 'Connecting...',
      color: '#F59E0B',
      dotColor: '#F59E0B',
    },
    connected: {label: 'Live', color: '#22C55E', dotColor: '#22C55E'},
    disconnected: {
      label: 'Disconnected',
      color: '#EF4444',
      dotColor: '#EF4444',
    },
  };

  const {label, color, dotColor} = statusConfig[status];

  const renderItem = useCallback(
    ({item, index}: {item: LeadData; index: number}) => (
      <LeadCard lead={item} index={index} />
    ),
    [],
  );

  const keyExtractor = useCallback(
    (item: LeadData, index: number) =>
      item.leadgen_id ? `${item.leadgen_id}_${index}` : `lead_${index}`,
    [],
  );

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" backgroundColor="#0F1120" />

      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Live Leads</Text>
          <Text style={styles.headerSubtitle}>
            {leads.length === 0
              ? 'Waiting for leads...'
              : `${leads.length} lead${leads.length !== 1 ? 's' : ''} received`}
          </Text>
        </View>

        {/* Connection Status Badge */}
        <View style={[styles.statusBadge, {borderColor: color}]}>
          <Animated.View
            style={[
              styles.statusDot,
              {
                backgroundColor: dotColor,
                transform: [{scale: pulseAnim}],
              },
            ]}
          />
          <Text style={[styles.statusLabel, {color}]}>{label}</Text>
        </View>
      </View>

      {/* Lead List */}
      {leads.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyIcon}>📋</Text>
          <Text style={styles.emptyTitle}>No leads yet</Text>
          <Text style={styles.emptyBody}>
            Submit a test lead from Meta&apos;s Lead Ads Testing Tool.{'\n'}
            It will appear here instantly.
          </Text>
        </View>
      ) : (
        <FlatList
          data={leads}
          renderItem={renderItem}
          keyExtractor={keyExtractor}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#0F1120',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#1E2235',
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: '#F1F5F9',
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 2,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
    gap: 6,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusLabel: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  listContent: {
    paddingTop: 8,
    paddingBottom: 24,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
    gap: 12,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 8,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#F1F5F9',
    textAlign: 'center',
  },
  emptyBody: {
    fontSize: 14,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 22,
  },
});

export default LiveLeadsScreen;
