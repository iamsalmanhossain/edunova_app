import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';

export interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  totalItems?: number;
  pageSize?: number;
}

function buildPageTokens(currentPage: number, totalPages: number): Array<number | 'ellipsis'> {
  if (totalPages <= 6) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const tokens: Array<number | 'ellipsis'> = [1];

  if (currentPage <= 3) {
    tokens.push(2, 3, 4, 'ellipsis', totalPages);
    return tokens;
  }

  if (currentPage >= totalPages - 2) {
    tokens.push('ellipsis', totalPages - 3, totalPages - 2, totalPages - 1, totalPages);
    return tokens;
  }

  tokens.push('ellipsis', currentPage - 1, currentPage, currentPage + 1, 'ellipsis', totalPages);
  return tokens;
}

export const Pagination: React.FC<PaginationProps> = ({
  currentPage,
  totalPages,
  onPageChange,
}) => {
  if (totalPages <= 1) return null;

  const safeCurrent = Math.min(Math.max(1, currentPage), totalPages);
  const tokens = buildPageTokens(safeCurrent, totalPages);

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        flexWrap: 'wrap',
        gap: 6,
        marginTop: 12,
        paddingVertical: 6,
      }}
    >
      <TouchableOpacity
        disabled={safeCurrent <= 1}
        onPress={() => onPageChange(safeCurrent - 1)}
        activeOpacity={0.8}
        accessibilityLabel="Previous page"
        style={{
          width: 38,
          height: 38,
          borderRadius: 11,
          backgroundColor: '#f4f8f5',
          borderWidth: 1,
          borderColor: '#dce5df',
          alignItems: 'center',
          justifyContent: 'center',
          opacity: safeCurrent <= 1 ? 0.4 : 1,
        }}
      >
        <ChevronLeft size={16} color="#0a4b32" />
      </TouchableOpacity>

      {tokens.map((token, index) => {
        if (token === 'ellipsis') {
          return (
            <View
              key={`ellipsis-${index}`}
              style={{
                minWidth: 24,
                height: 38,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text style={{ fontSize: 13, fontWeight: '800', color: '#5a6b62' }}>...</Text>
            </View>
          );
        }

        const isActive = token === safeCurrent;
        return (
          <TouchableOpacity
            key={token}
            onPress={() => {
              if (!isActive) onPageChange(token);
            }}
            activeOpacity={0.85}
            style={{
              minWidth: 38,
              height: 38,
              paddingHorizontal: 8,
              borderRadius: 11,
              backgroundColor: isActive ? '#0a4b32' : '#f4f8f5',
              borderWidth: 1,
              borderColor: isActive ? '#0a4b32' : '#dce5df',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text
              style={{
                fontSize: 13,
                fontWeight: isActive ? '900' : '700',
                color: isActive ? '#ffffff' : '#0f1f17',
              }}
            >
              {token}
            </Text>
          </TouchableOpacity>
        );
      })}

      <TouchableOpacity
        disabled={safeCurrent >= totalPages}
        onPress={() => onPageChange(safeCurrent + 1)}
        activeOpacity={0.8}
        accessibilityLabel="Next page"
        style={{
          width: 38,
          height: 38,
          borderRadius: 11,
          backgroundColor: '#f4f8f5',
          borderWidth: 1,
          borderColor: '#dce5df',
          alignItems: 'center',
          justifyContent: 'center',
          opacity: safeCurrent >= totalPages ? 0.4 : 1,
        }}
      >
        <ChevronRight size={16} color="#0a4b32" />
      </TouchableOpacity>
    </View>
  );
};
