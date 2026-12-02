import React, { useState, useEffect } from 'react'
import PropTypes from 'prop-types'
import ErrorBoundary from 'react-error-boundary'
import NotFound from '@spectrum-icons/illustrations/NotFound'
import {
  Flex,
  Grid,
  Heading,
  Content,
  ProgressCircle,
  IllustratedMessage,
  Text,
  View,
  ButtonGroup,
  TableView,
  TableHeader,
  TableBody,
  Column,
  Row,
  Cell,
  Link,
  TextField,
  Button
} from '@adobe/react-spectrum'
// import TreeNode from './TreeNode'
import actions from '../config.json'
import actionWebInvoke, { formatBytes } from '../utils'
import FileDetailsView from './FileDetailsView'
// import FileTree from './FileTree'
import FileUpload from './FileUpload'

function timeSince(_date) {
  let date = new Date(_date).getTime()
  let seconds = Math.floor((new Date() - date) / 1000)
  switch (true) {
    case seconds < 60:
      return seconds + ' seconds ago'
    case seconds < (60 * 60):
      return Math.floor(seconds / 60) + ' minutes ago'
    case seconds < (60 * 60 * 24):
      return Math.floor(seconds / 60 / 60) + ' hours ago'
    default:
      return Math.floor(seconds / 60 / 60 / 24) + ' days ago'
  }
}

function FilesView(props) {
  const [state, setState] = useState({
    currentPath: '/',
    pathInput: '/',
    selectedFile: null,
    page: 1,
    pageSize: 20,
    total: 0,
    fileList: [],
    isLoading: false,
    error: null
  })

  const fetchFiles = async () => {
    if (!props.owCreds.namespace || !props.owCreds.auth) {
      setState(prev => ({
        ...prev,
        isLoading: false,
        error: 'Enter your namespace and auth, then click Connect.',
        fileList: [],
        total: 0,
        selectedFile: null
      }))
      return
    }

    setState(prev => ({...prev, isLoading: true, error: null}))
    
    const headers = {}
    const params = {
      owNamespace: props.owCreds.namespace,
      owAuth: props.owCreds.auth,
      path: state.currentPath,
      page: state.page - 1,
      pageSize: state.pageSize
    }
    
    if (props.ims) {
      if (props.ims.token && !headers.authorization) {
        headers.authorization = `Bearer ${props.ims.token}`
      }
      if (props.ims.org && !headers['x-gw-ims-org-id']) {
        headers['x-gw-ims-org-id'] = props.ims.org
      }
    }

    try {
      const response = await actionWebInvoke(actions['files-explorer/file-list'], headers, params)
      setState(prev => ({
        ...prev,
        fileList: response.fileList,
        total: response.total,
        isLoading: false
      }))
    } catch (err) {
      setState(prev => ({
        ...prev,
        error: err.message,
        isLoading: false
      }))
    }
  }

  useEffect(() => {
    fetchFiles()
  }, [state.currentPath, state.page, props.owCreds.namespace, props.owCreds.auth])

  const handlePathSubmit = () => {
    const path = state.pathInput
    setState(prev => ({...prev, currentPath: path, pathInput: path, page: 1}))
  }

  const handleKeyPress = (event) => {
    if (event.key === 'Enter') {
      handlePathSubmit()
    }
  }

  const goToPage = (page) => {
    setState(prev => ({...prev, page}))
  }

  const totalPages = Math.ceil(state.total / state.pageSize)

  const handleDelete = () => {
    setState(prev => ({...prev, selectedFile: null}))
    fetchFiles()
  }

  return (
    <View width="size-6000">
      <Flex direction="column" gap="size-200">
        <Flex direction="row" justifyContent="space-between" alignItems="center">
          <Heading level={1}>Files</Heading>
          <View>
            <FileUpload 
              ims={props.ims}
              owCreds={props.owCreds}
              actionWebInvoke={actionWebInvoke}
              onUploadComplete={fetchFiles}
              currentPath={state.currentPath}
            />
          </View>
        </Flex>
        <Flex width='50vw' direction="row" gap="size-100" alignItems="end">
          <TextField
            label="Path"
            value={state.pathInput}
            onChange={(value) => setState(prev => ({...prev, pathInput: value}))}
            onKeyPress={handleKeyPress}
            width="size-4600"
          />
          <Flex gap="size-100" alignItems="center">
            <Button
              variant="primary"
              onPress={handlePathSubmit}
              isDisabled={state.isLoading}
            >
              Go
            </Button>
            {state.isLoading && (
              <ProgressCircle
                aria-label="loading"
                isIndeterminate
                size="S"
              />
            )}
          </Flex>
        </Flex>
        <Flex width='50vw' justifyContent="space-between" alignItems="center" gap="size-100">
          <ButtonGroup>
            <Button
              variant="primary"
              onPress={() => goToPage(1)}
              isDisabled={state.page === 1 || state.isLoading}
            >
              First
            </Button>
            <Button
              variant="primary"
              onPress={() => goToPage(state.page - 1)}
              isDisabled={state.page === 1 || state.isLoading}
            >
              Previous
            </Button>
            <Button
              variant="primary"
              onPress={() => goToPage(state.page + 1)}
              isDisabled={state.page === totalPages || state.isLoading}
            >
              Next
            </Button>
            <Button
              variant="primary"
              onPress={() => goToPage(totalPages)}
              isDisabled={state.page === totalPages || state.isLoading}
            >
              Last
            </Button>
          </ButtonGroup>
          <Text>Page {state.page} of {totalPages}</Text>
        </Flex>
      </Flex>
      {state.error && (
        <IllustratedMessage height='80vh'
        width='80vw' justifySelf='flex-start'>
          <NotFound />
          <Heading>Failure! No results.</Heading>
          <Content>
          <Text>
            {state.error}
            </Text>
          </Content>
        </IllustratedMessage>
      )}
      {!state.error && (
        <Grid areas={['files details']}
          columns={['2fr', '1fr']}
          rows={['auto']}
          height='80vh'
          width='80vw'
          gap='size-100'>
          <View overflow="scroll" 
              borderColor="celery-700" 
              gridArea='files'  
              borderWidth="thin">
            <TableView
              aria-label="Files"
              selectionMode="single"
              onSelectionChange={(keys) => {
                const key = keys.values().next().value
                if (key) {
                  const file = state.fileList.find(f => f.name === key)
                  setState(prev => ({...prev, selectedFile: file}))
                }
              }}
            >
              <TableHeader>
                <Column width="60%">Name</Column>
                <Column width="15%">Size</Column>
                <Column width="18%">Modified</Column>
              </TableHeader>
              <TableBody items={state.fileList}>
                {(item) => (
                  <Row key={item.name}>
                    <Cell>
                      <Link>{item.name}</Link>
                    </Cell>
                    <Cell>{formatBytes(item.contentLength)}</Cell>
                    <Cell>{timeSince(item.lastModified)}</Cell>
                  </Row>
                )}
              </TableBody>
            </TableView>
          </View>
          <View borderColor="magenta-700" >
            <FileDetailsView 
              selectedFile={state.selectedFile} 
              ims={props.ims} 
              owCreds={props.owCreds}
              actionWebInvoke={actionWebInvoke}
              currentPath={state.currentPath}
              onDelete={handleDelete}
            />
          </View>
        </Grid>
      )}
    </View>
  )
}

FilesView.propTypes = {
  runtime: PropTypes.any,
  ims: PropTypes.any,
  owCreds: PropTypes.object
}

export default FilesView

