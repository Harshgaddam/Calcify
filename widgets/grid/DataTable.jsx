import React from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { Card, DataTable, Text, useTheme } from "react-native-paper";

const DataTableComponent = ({
  data = [],
  columns = [],
  pagination = false,
  numberOfItemsPerPage = 10,
  onRowPress = null,
  style = {},
  cellTextStyle = {},
  headerTextStyle = {},
  formatINR = (num) => num?.toLocaleString("en-IN") || "0",
}) => {
  const theme = useTheme();
  const [page, setPage] = React.useState(0);
  const from = page * numberOfItemsPerPage;
  const to = Math.min((page + 1) * numberOfItemsPerPage, data.length);

  const renderCell = (item, column, index) => {
    const value = item[column.dataIndex || column.key];
    const cellStyle = column.width
      ? { width: column.width, maxWidth: column.width }
      : {};

    return (
      <DataTable.Cell key={column.key} style={[styles.cell, cellStyle]}>
        <Text
          variant="bodyMedium"
          style={[
            styles.cellText,
            { color: theme.colors.onSurface },
            cellTextStyle,
          ]}
          numberOfLines={1}
          ellipsizeMode="tail"
        >
          {column.render ? column.render(value, item, index) : value}
        </Text>
      </DataTable.Cell>
    );
  };

  const renderHeader = () => (
    <DataTable.Header>
      {columns.map((column) => (
        <DataTable.Title
          key={column.key}
          style={
            column.width ? { width: column.width, maxWidth: column.width } : {}
          }
        >
          <Text
            variant="labelMedium"
            style={[
              styles.headerText,
              { color: theme.colors.primary },
              headerTextStyle,
            ]}
            numberOfLines={1}
          >
            {column.title}
          </Text>
        </DataTable.Title>
      ))}
    </DataTable.Header>
  );

  return (
    <View style={[styles.container, style]}>
      <Card style={styles.card}>
        <ScrollView horizontal showsHorizontalScrollIndicator={true}>
          <DataTable style={styles.dataTable}>
            {renderHeader()}

            {data.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Text
                  variant="bodyMedium"
                  style={[
                    styles.emptyText,
                    { color: theme.colors.onSurfaceVariant },
                  ]}
                >
                  No data available
                </Text>
              </View>
            ) : (
              <>
                {data.slice(from, to).map((item, index) => (
                  <DataTable.Row
                    key={item.key || index}
                    style={styles.row}
                    onPress={() => onRowPress && onRowPress(item, index)}
                  >
                    {columns.map((column) => renderCell(item, column, index))}
                  </DataTable.Row>
                ))}

                {pagination && data.length > numberOfItemsPerPage && (
                  <View style={styles.paginationContainer}>
                    <DataTable.Pagination
                      page={page}
                      numberOfPages={Math.ceil(
                        data.length / numberOfItemsPerPage,
                      )}
                      onPageChange={(page) => setPage(page)}
                      label={`${from + 1}-${to} of ${data.length}`}
                      showFastPaginationControls
                      numberOfItemsPerPage={numberOfItemsPerPage}
                    />
                  </View>
                )}
              </>
            )}
          </DataTable>
        </ScrollView>
      </Card>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 8,
  },
  card: {
    elevation: 2,
    borderRadius: 8,
    marginHorizontal: 4,
  },
  dataTable: {
    backgroundColor: "transparent",
  },
  headerText: {
    fontWeight: "600",
  },
  row: {
    borderBottomColor: "#f0f0f0",
  },
  cell: {
    paddingHorizontal: 8,
  },
  cellText: {
    fontSize: 14,
  },
  emptyContainer: {
    padding: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyText: {
    textAlign: "center",
  },
  paginationContainer: {
    alignSelf: "flex-start",
  },
});

export default DataTableComponent;
