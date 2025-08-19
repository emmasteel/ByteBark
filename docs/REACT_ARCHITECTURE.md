# React Frontend Architecture

## Overview

The ByteBark frontend has been successfully refactored from a 850+ line vanilla JavaScript application to a modern React.js application with TypeScript. The refactor maintains all existing functionality while providing a more modular, maintainable, and flexible architecture.

## Architecture

### Component Structure

```
src/client/src/
├── components/           # React components
│   ├── App.tsx          # Main app component
│   ├── Header.tsx       # Authentication and site header
│   ├── DataGeneration.tsx    # Demo data generation form
│   ├── DatasetManagement.tsx # Dataset loading and search
│   ├── ExportOptions.tsx     # Format selection and export
│   ├── ResultDisplay.tsx     # Data preview and results
│   ├── ErrorDisplay.tsx      # Reusable error component
│   ├── LoadingSpinner.tsx    # Loading state component
│   └── Footer.tsx            # Site footer
├── hooks/               # Custom React hooks
│   └── useAppContext.tsx     # Global state management
├── services/            # API integration
│   └── api.ts               # API service layer
├── types/               # TypeScript definitions
│   └── index.ts             # Application types
└── main.tsx             # React app entry point
```

### State Management

The application uses React Context API for centralized state management:

- **Authentication**: User login status and profile
- **Data Generation**: Current generated data and metadata
- **Export Management**: Selected format and options
- **Dataset Management**: Loaded datasets, search, and pagination
- **Loading States**: Per-feature loading indicators
- **Error Handling**: Categorized error messages

### Key Features

#### Modular Components
- Each UI section is a self-contained React component
- Reusable components reduce code duplication
- Clear separation of concerns

#### Type Safety
- Full TypeScript implementation
- Strong typing for API responses and component props
- Better developer experience and fewer runtime errors

#### Responsive Design
- Maintains existing CSS architecture
- Component-based styling preserved
- Mobile-first responsive design

#### Accessibility
- ARIA roles and labels maintained
- Keyboard navigation for format chips
- Screen reader friendly

## Development

### Scripts

```bash
# Development with hot reload
npm run dev

# Build for production
npm run build

# Run backend only
npm run server:dev

# Run frontend only
npm run client:dev
```

### Build Process

The build process uses Vite for fast bundling:

1. **Server Build**: TypeScript compilation (`tsc`)
2. **Client Build**: Vite bundling with React support
3. **Asset Copy**: CSS files copied to build output

### Technology Stack

- **React 18** with TypeScript
- **Vite** for build tooling and development server
- **Context API** for state management
- **CSS Modules** compatible (existing CSS preserved)
- **Express.js** backend (unchanged)

## API Integration

The frontend maintains 100% compatibility with the existing backend APIs:

- `/api/demo-data/generate` - Generate demo data
- `/api/demo-data/export` - Export in various formats
- `/api/demo-data/save` - Save to Cosmos DB
- `/api/demo-data/datasets` - List saved datasets
- `/auth/*` - Authentication endpoints

## Migration Benefits

1. **Maintainability**: Modular components easier to update
2. **Scalability**: Easy to add new features and UI states
3. **Developer Experience**: TypeScript and modern tooling
4. **Performance**: Optimized React rendering and Vite bundling
5. **Testing**: Component-based architecture supports better testing
6. **Flexibility**: Data-driven UI enables dynamic features

## Testing

All existing backend tests (91 tests) continue to pass, ensuring no regression in API functionality. The component-based architecture supports future frontend testing implementation.

## Deployment

The React application builds to static files served by the existing Express.js server. No changes required to deployment infrastructure or Azure configuration.