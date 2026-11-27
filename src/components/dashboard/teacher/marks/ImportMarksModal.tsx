import React from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { FileSpreadsheet, Upload, X } from 'lucide-react-native';

export type ImportFormat = 'json' | 'csv' | 'excel';

interface ImportMarksModalProps {
  visible: boolean;
  onClose: () => void;
  importFormat: ImportFormat;
  setImportFormat: (f: ImportFormat) => void;
  rawJsonInput: string;
  setRawJsonInput: (s: string) => void;
  rawCsvInput: string;
  setRawCsvInput: (s: string) => void;
  excelAsset: { uri: string; name: string; mimeType: string; file?: File } | null;
  onPickFile: (format: ImportFormat) => void;
  isImporting: boolean;
  onImport: () => void;
}

export const ImportMarksModal: React.FC<ImportMarksModalProps> = ({
  visible,
  onClose,
  importFormat,
  setImportFormat,
  rawJsonInput,
  setRawJsonInput,
  rawCsvInput,
  setRawCsvInput,
  excelAsset,
  onPickFile,
  isImporting,
  onImport,
}) => {
  const isDisabled =
    isImporting ||
    (importFormat === 'json' && !rawJsonInput.trim()) ||
    (importFormat === 'csv' && !rawCsvInput.trim()) ||
    (importFormat === 'excel' && !excelAsset);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View
        style={{
          flex: 1,
          backgroundColor: 'rgba(15, 31, 23, 0.55)',
          justifyContent: 'center',
          alignItems: 'center',
          padding: 16,
        }}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View
          style={{
            width: '100%',
            maxWidth: 480,
            backgroundColor: '#ffffff',
            borderRadius: 22,
            padding: 16,
            gap: 12,
          }}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 10,
                  backgroundColor: '#ecfdf5',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <FileSpreadsheet size={18} color="#0a4b32" />
              </View>
              <Text style={{ fontSize: 16, fontWeight: '900', color: '#0f1f17' }}>
                Import Marks
              </Text>
            </View>
            <TouchableOpacity onPress={onClose}>
              <X size={18} color="#5a6b62" />
            </TouchableOpacity>
          </View>

          <View
            style={{
              flexDirection: 'row',
              backgroundColor: '#f1f5f3',
              borderRadius: 11,
              padding: 4,
              gap: 4,
            }}
          >
            {(
              [
                { key: 'json', label: 'JSON' },
                { key: 'csv', label: 'CSV' },
                { key: 'excel', label: 'Excel' },
              ] as const
            ).map((fmt) => {
              const active = importFormat === fmt.key;
              return (
                <TouchableOpacity
                  key={fmt.key}
                  onPress={() => setImportFormat(fmt.key)}
                  style={{
                    flex: 1,
                    paddingVertical: 8,
                    borderRadius: 8,
                    alignItems: 'center',
                    backgroundColor: active ? '#ffffff' : 'transparent',
                  }}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: active ? '900' : '700',
                      color: active ? '#0a4b32' : '#5a6b62',
                    }}
                  >
                    {fmt.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {importFormat === 'json' && (
            <>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <Text style={{ fontSize: 11.5, color: '#5a6b62', flex: 1 }}>
                  Paste JSON or choose a `.json` file
                </Text>
                <TouchableOpacity
                  onPress={() => onPickFile('json')}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 5,
                    backgroundColor: '#ecfdf5',
                    paddingHorizontal: 10,
                    paddingVertical: 6,
                    borderRadius: 8,
                  }}
                >
                  <Upload size={12} color="#0a4b32" />
                  <Text style={{ fontSize: 11, fontWeight: '800', color: '#0a4b32' }}>
                    Pick .json
                  </Text>
                </TouchableOpacity>
              </View>
              <TextInput
                value={rawJsonInput}
                onChangeText={setRawJsonInput}
                multiline
                numberOfLines={6}
                placeholder='[{"rollNo": "6211001", "obtainedMarks": 27}]'
                textAlignVertical="top"
                style={{
                  backgroundColor: '#fafcfb',
                  borderWidth: 1,
                  borderColor: '#dce3df',
                  borderRadius: 12,
                  padding: 12,
                  minHeight: 130,
                  fontSize: 12.5,
                  color: '#0f1f17',
                }}
              />
            </>
          )}

          {importFormat === 'csv' && (
            <>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <Text style={{ fontSize: 11.5, color: '#5a6b62', flex: 1 }}>
                  Paste CSV (`rollNo,obtainedMarks`) or pick a `.csv` file
                </Text>
                <TouchableOpacity
                  onPress={() => onPickFile('csv')}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 5,
                    backgroundColor: '#ecfdf5',
                    paddingHorizontal: 10,
                    paddingVertical: 6,
                    borderRadius: 8,
                  }}
                >
                  <Upload size={12} color="#0a4b32" />
                  <Text style={{ fontSize: 11, fontWeight: '800', color: '#0a4b32' }}>
                    Pick .csv
                  </Text>
                </TouchableOpacity>
              </View>
              <TextInput
                value={rawCsvInput}
                onChangeText={setRawCsvInput}
                multiline
                numberOfLines={6}
                placeholder={'rollNo,obtainedMarks,remarks\n6211001,27,Good\n6211002,24,'}
                textAlignVertical="top"
                style={{
                  backgroundColor: '#fafcfb',
                  borderWidth: 1,
                  borderColor: '#dce3df',
                  borderRadius: 12,
                  padding: 12,
                  minHeight: 130,
                  fontSize: 12.5,
                  color: '#0f1f17',
                }}
              />
            </>
          )}

          {importFormat === 'excel' && (
            <TouchableOpacity
              onPress={() => onPickFile('excel')}
              style={{
                borderWidth: 1.5,
                borderStyle: 'dashed',
                borderColor: excelAsset ? '#0a4b32' : '#cbd5e1',
                backgroundColor: excelAsset ? '#ecfdf5' : '#fafcfb',
                borderRadius: 14,
                padding: 20,
                alignItems: 'center',
                gap: 8,
              }}
            >
              <FileSpreadsheet size={28} color="#0a4b32" />
              <Text style={{ fontSize: 13, fontWeight: '800', color: '#0f1f17', textAlign: 'center' }}>
                {excelAsset ? excelAsset.name : 'Tap to choose Excel (.xlsx / .xls) file'}
              </Text>
              <Text style={{ fontSize: 11, color: '#5a6b62', textAlign: 'center' }}>
                Columns: rollNo, obtainedMarks, remarks (optional)
              </Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            disabled={isDisabled}
            onPress={onImport}
            style={{
              backgroundColor: '#0a4b32',
              borderRadius: 12,
              height: 44,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: isDisabled ? 0.55 : 1,
            }}
          >
            <Text style={{ fontSize: 13.5, fontWeight: '800', color: '#ffffff' }}>
              {isImporting ? 'Importing...' : `Import ${importFormat.toUpperCase()} Marks`}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};
