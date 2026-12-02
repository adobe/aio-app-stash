import React, { useState } from 'react'
import PropTypes from 'prop-types'
import {
  Content,
  Heading,
  Text,
  Button,
  Divider,
  View,
  Flex,
  ProgressCircle,
  Dialog,
  DialogTrigger,
  AlertDialog
} from '@adobe/react-spectrum'
import DownloadFromCloud from '@spectrum-icons/workflow/DownloadFromCloud'
import Delete from '@spectrum-icons/workflow/Delete'
import actions from '../config.json'
import actionWebInvoke, { formatBytes } from '../utils'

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

function FileDetailsView(props) {
  const [isDownloading, setIsDownloading] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  const handleDownload = async () => {
    setIsDownloading(true)
    const headers = {}
    const params = {
      owNamespace: props.owCreds.namespace,
      owAuth: props.owCreds.auth,
      path: props.selectedFile.name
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
      let downloadUrl = props.selectedFile.url
      if (!downloadUrl.includes('/public/')) {
        const response = await actionWebInvoke(actions['files-explorer/file-gen-url'], headers, params)
        downloadUrl = response.preSignUrl
      }
      const a = document.createElement('a')
      a.href = downloadUrl
      a.download = props.selectedFile.name.split('/').pop()
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
    } catch (err) {
      console.error(err)
    } finally {
      setIsDownloading(false)
    }
  }

  const handleDelete = async () => {
    setIsDeleting(true)
    const headers = {}
    const params = {
      owNamespace: props.owCreds.namespace,
      owAuth: props.owCreds.auth,
      path: props.selectedFile.name.startsWith('/') ? props.selectedFile.name : '/' + props.selectedFile.name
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
      await actionWebInvoke(actions['files-explorer/file-delete'], headers, params)
      if (props.onDelete) {
        props.onDelete()
      }
    } catch (err) {
      console.error(err)
    } finally {
      setIsDeleting(false)
    }
  }

  if (!props.selectedFile) {
    return (
      <View>
        <Content>
          <Text>Select a file to view details</Text>
        </Content>
      </View>
    )
  }

  return (
    <View>
      <Flex direction="column" gap="size-200">
        <Flex direction="column" justifyContent="space-between" alignItems="start">
          <Heading level={3}>{props.selectedFile.name}</Heading>
          <Flex gap="size-100">
            <Button
              variant="primary"
              onPress={handleDownload}
              isDisabled={isDownloading}
            >
              {isDownloading ? (
                <ProgressCircle size="S" isIndeterminate />
              ) : (
                <DownloadFromCloud size="S" />
              )}
              <Text>Download</Text>
            </Button>
            <DialogTrigger>
              <Button
                variant="negative"
                isDisabled={isDeleting}
              >
                {isDeleting ? (
                  <ProgressCircle size="S" isIndeterminate />
                ) : (
                  <Delete size="S" />
                )}
                <Text>Delete</Text>
              </Button>
              <AlertDialog
                title="Delete File"
                variant="destructive"
                primaryActionLabel="Delete"
                cancelLabel="Cancel"
                onPrimaryAction={handleDelete}
              >
                Are you sure you want to delete this file? This action cannot be undone.
              </AlertDialog>
            </DialogTrigger>
          </Flex>
        </Flex>
        <Divider size="S" />
        <Flex direction="column" gap="size-100">
          <View>
            <Text><strong>Path:</strong> {props.selectedFile.name}</Text>
          </View>
          <View>
            <Text><strong>URL:</strong> {props.selectedFile.url}</Text>
          </View>
          <View>
            <Text><strong>Size:</strong> {formatBytes(props.selectedFile.contentLength)}</Text>
          </View>
          <View>
            <Text><strong>Type:</strong> {props.selectedFile.contentType}</Text>
          </View>
          <View>
            <Text><strong>Created:</strong> {timeSince(props.selectedFile.creationTime)}</Text>
          </View>
          <View>
            <Text><strong>Modified:</strong> {timeSince(props.selectedFile.lastModified)}</Text>
          </View>
        </Flex>
      </Flex>
    </View>
  )
}

FileDetailsView.propTypes = {
  selectedFile: PropTypes.object,
  ims: PropTypes.any,
  owCreds: PropTypes.object,
  actionWebInvoke: PropTypes.func,
  currentPath: PropTypes.string,
  onDelete: PropTypes.func
}

export default FileDetailsView

